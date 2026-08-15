/* route.js — delivery route optimiser for a one-truck-at-a-time operation.
 *
 * This is a Vehicle Routing Problem with time windows and capacity. Exact
 * solutions are overkill for 6–12 stops, so we do what the literature calls a
 * construct-then-improve heuristic, which lands within a few percent of optimal
 * at this size and runs in milliseconds on a phone:
 *
 *   1. Split the day's orders into trips that fit the truck (bins + weight).
 *   2. Build each trip with a TIME-ORIENTED nearest-neighbour: the next stop is
 *      the one that is cheapest on a blend of drive time and how soon its
 *      receiving window slams shut. Pure "nearest" ignores that a dock closing
 *      at 09:30 is not negotiable.
 *   3. Improve with 2-opt (reverse a segment) and Or-opt (relocate one stop),
 *      scoring on drive time + a heavy lateness penalty so the optimiser will
 *      happily drive further to make a window.
 *
 * Distances are straight-line (haversine) scaled by a road-winding factor. That
 * needs no API key, no network and no billing account, which is why it works at
 * 5am in a field.
 *
 * Its limits, honestly: this territory runs ~120 miles from Sumas to Seattle,
 * Oak Harbor is on an island, and I-5 through Everett is nothing like 32 mph on a
 * weekday morning. COMPARISONS stay trustworthy — which origin to load at, what
 * order to drive the stops — because every option carries the same error. Absolute
 * clock times drift. Swapping in a real distance matrix is one function,
 * `makeMatrix` (see docs/04).
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    avgSpeedMph: 32,     // local roads, loaded truck, town driving
    windingFactor: 1.25, // straight-line -> actual road distance
    depotLoadMin: 30,    // morning load-out before the first stop
    latePenaltyPerMin: 12, // one minute late costs as much as 12 minutes of driving
    earlyWaitPenalty: 0.25 // waiting at a dock is cheap but not free
  };

  function toRad(d) { return d * Math.PI / 180; }

  function haversineMi(a, b) {
    var R = 3958.8;
    var dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    var la1 = toRad(a.lat), la2 = toRad(b.lat);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function makeMatrix(points, opts) {
    var n = points.length, mi = [], min = [];
    for (var i = 0; i < n; i++) {
      mi.push([]); min.push([]);
      for (var j = 0; j < n; j++) {
        var d = haversineMi(points[i], points[j]) * opts.windingFactor;
        mi[i].push(d);
        min[i].push(d / opts.avgSpeedMph * 60);
      }
    }
    return { miles: mi, mins: min };
  }

  /* Walk a stop order and produce arrival/departure times plus lateness. */
  function simulate(order, stops, m, startMin, opts) {
    var t = startMin, miles = 0, lateMin = 0, waitMin = 0, legs = [];
    var prev = 0; // index 0 is the depot
    for (var k = 0; k < order.length; k++) {
      var idx = order[k];
      var drive = m.mins[prev][idx];
      miles += m.miles[prev][idx];
      var arrive = t + drive;
      var s = stops[idx - 1];
      var wait = 0;
      if (arrive < s.openMin) { wait = s.openMin - arrive; arrive = s.openMin; }
      var late = Math.max(0, arrive - s.closeMin);
      lateMin += late; waitMin += wait;
      legs.push({ stopIndex: idx, driveMin: drive, arrive: arrive,
                  depart: arrive + s.serviceMin, wait: wait, late: late,
                  miles: m.miles[prev][idx] });
      t = arrive + s.serviceMin;
      prev = idx;
    }
    miles += m.miles[prev][0];
    var backMin = m.mins[prev][0];
    return { legs: legs, miles: miles, endMin: t + backMin,
             lateMin: lateMin, waitMin: waitMin, returnMin: backMin };
  }

  function cost(sim, opts) {
    return (sim.endMin) + sim.lateMin * opts.latePenaltyPerMin + sim.waitMin * opts.earlyWaitPenalty;
  }

  /* Time-oriented nearest neighbour. */
  function construct(stops, m, startMin, opts) {
    var n = stops.length, unused = [], order = [];
    for (var i = 1; i <= n; i++) unused.push(i);
    var cur = 0, t = startMin;

    while (unused.length) {
      var best = null, bestScore = Infinity;
      for (var k = 0; k < unused.length; k++) {
        var idx = unused[k], s = stops[idx - 1];
        var drive = m.mins[cur][idx];
        var arrive = Math.max(t + drive, s.openMin);
        var late = Math.max(0, arrive - s.closeMin);
        // Urgency: how much slack is left before this dock closes.
        var slack = s.closeMin - (t + drive);
        var score = drive + late * opts.latePenaltyPerMin + Math.max(0, slack) * 0.35;
        if (score < bestScore) { bestScore = score; best = k; }
      }
      var chosen = unused.splice(best, 1)[0];
      var st = stops[chosen - 1];
      t = Math.max(t + m.mins[cur][chosen], st.openMin) + st.serviceMin;
      cur = chosen;
      order.push(chosen);
    }
    return order;
  }

  /* 2-opt: reverse every sub-segment, keep improvements. */
  function twoOpt(order, stops, m, startMin, opts) {
    var best = order.slice();
    var bestCost = cost(simulate(best, stops, m, startMin, opts), opts);
    var improved = true, guard = 0;
    while (improved && guard++ < 60) {
      improved = false;
      for (var i = 0; i < best.length - 1; i++) {
        for (var j = i + 1; j < best.length; j++) {
          var cand = best.slice(0, i)
            .concat(best.slice(i, j + 1).reverse())
            .concat(best.slice(j + 1));
          var c = cost(simulate(cand, stops, m, startMin, opts), opts);
          if (c < bestCost - 1e-9) { best = cand; bestCost = c; improved = true; }
        }
      }
    }
    return best;
  }

  /* Or-opt: lift one stop out and reinsert it anywhere else. Fixes the classic
     "one stop stranded on the wrong side of town" that 2-opt cannot undo. */
  function orOpt(order, stops, m, startMin, opts) {
    var best = order.slice();
    var bestCost = cost(simulate(best, stops, m, startMin, opts), opts);
    var improved = true, guard = 0;
    while (improved && guard++ < 60) {
      improved = false;
      for (var i = 0; i < best.length; i++) {
        var moved = best[i];
        var without = best.slice(0, i).concat(best.slice(i + 1));
        for (var j = 0; j <= without.length; j++) {
          if (j === i) continue;
          var cand = without.slice(0, j).concat([moved]).concat(without.slice(j));
          var c = cost(simulate(cand, stops, m, startMin, opts), opts);
          // Accept and restart. Continuing the inner loop here would keep
          // splicing against the now-stale `without`, which silently drops stops.
          if (c < bestCost - 1e-9) { best = cand; bestCost = c; improved = true; break; }
        }
        if (improved) break;
      }
    }
    return best;
  }

  /* Greedy capacity split: fill a truck, start another trip when it is full.
     Ordered by how soon each dock closes, because a second trip cannot start
     until the first one is back and reloaded — so anything with a hard morning
     cut-off has to be on the FIRST truck. Geography only breaks ties; the 2-opt
     pass reorders within a trip anyway, so a slightly scattered group is cheap
     while a missed receiving window is not. */
  function splitByCapacity(stops, truck, warnings) {
    if (!truck || (!truck.binCap && !truck.lbCap)) return [stops.map(function (_, i) { return i; })];
    var idx = stops.map(function (_, i) { return i; });
    var cx = stops.reduce(function (a, s) { return a + s.lat; }, 0) / stops.length;
    var cy = stops.reduce(function (a, s) { return a + s.lng; }, 0) / stops.length;
    var angle = function (i) {
      return Math.atan2(stops[i].lat - cx, stops[i].lng - cy);
    };
    idx.sort(function (a, b) {
      return (stops[a].closeMin - stops[b].closeMin) || (angle(a) - angle(b));
    });

    var trips = [], cur = [], bins = 0, lbs = 0;
    idx.forEach(function (i) {
      var s = stops[i];
      if (truck.binCap && s.bins > truck.binCap) {
        warnings.push(s.label + ' alone needs ' + s.bins + ' bins but ' + truck.name +
          ' holds ' + truck.binCap + ' — this stop needs its own trip or a bigger truck.');
      }
      var overBins = truck.binCap && bins + s.bins > truck.binCap;
      var overLbs = truck.lbCap && lbs + s.weight > truck.lbCap;
      if (cur.length && (overBins || overLbs)) { trips.push(cur); cur = []; bins = 0; lbs = 0; }
      cur.push(i); bins += s.bins; lbs += s.weight;
    });
    if (cur.length) trips.push(cur);
    return trips;
  }

  /**
   * plan({ depot, stops, truck, startMin, crewBase, options })
   *   stops: [{ id, label, lat, lng, openMin, closeMin, serviceMin, bins, weight }]
   *   crewBase: optional { lat, lng, name } — where the crew's day starts and ends.
   *
   * Why crewBase matters here and not in a normal delivery business: Honey Farms
   * has no hired drivers. The family does it around full-time jobs, driving from
   * Ferndale to a loading point 23–40 miles away before a single pumpkin moves,
   * and driving home after the last stop. That deadhead is 1.5–2.5 hours a day of
   * pure cost, and the scarce resource in this operation is family hours, not truck
   * space. A plan that only counts depot-to-depot miles hides the thing that
   * actually decides whether a run is worth doing.
   *
   * Returns { trips, totalMiles, totalMin, crewDay, warnings }
   */
  function plan(cfg) {
    var opts = Object.assign({}, DEFAULTS, cfg.options || {});
    var depot = cfg.depot;
    var allStops = cfg.stops || [];
    var startMin = cfg.startMin != null ? cfg.startMin : 6 * 60;
    var warnings = [];

    if (!allStops.length) {
      return { trips: [], totalMiles: 0, totalMin: 0, warnings: ['No stops to route.'] };
    }

    var groups = splitByCapacity(allStops, cfg.truck, warnings);
    if (groups.length > 1) {
      // Say WHICH limit was hit — "over capacity" sends people counting bins
      // when the real problem is weight, which is usually what bites first.
      var totBins = allStops.reduce(function (a, s) { return a + s.bins; }, 0);
      var totLbs = allStops.reduce(function (a, s) { return a + s.weight; }, 0);
      var why = [];
      if (cfg.truck && cfg.truck.binCap && totBins > cfg.truck.binCap) {
        why.push(totBins + ' bins vs ' + cfg.truck.binCap);
      }
      if (cfg.truck && cfg.truck.lbCap && totLbs > cfg.truck.lbCap) {
        why.push(Math.round(totLbs).toLocaleString() + ' lb vs ' +
                 cfg.truck.lbCap.toLocaleString() + ' lb');
      }
      warnings.push('Too much for one load on the ' + (cfg.truck ? cfg.truck.name : 'truck') +
        (why.length ? ' (' + why.join(', ') + ')' : '') +
        ' — split into ' + groups.length + ' trips.');
    }

    var trips = [], totalMiles = 0, tripStart = startMin;

    groups.forEach(function (g, gi) {
      var stops = g.map(function (i) { return allStops[i]; });
      var points = [depot].concat(stops);
      var m = makeMatrix(points, opts);

      var order = construct(stops, m, tripStart, opts);
      order = twoOpt(order, stops, m, tripStart, opts);
      order = orOpt(order, stops, m, tripStart, opts);
      order = twoOpt(order, stops, m, tripStart, opts);

      var sim = simulate(order, stops, m, tripStart, opts);

      // Compare against the naive "just go in the order they were entered" plan
      // so the crew can see what the optimiser actually bought them.
      var naive = stops.map(function (_, i) { return i + 1; });
      var naiveSim = simulate(naive, stops, m, tripStart, opts);

      var seq = order.map(function (idx, k) {
        var leg = sim.legs[k], s = stops[idx - 1];
        return {
          stop: s,
          seq: k + 1,
          arrive: leg.arrive,
          depart: leg.depart,
          driveMin: leg.driveMin,
          miles: leg.miles,
          wait: leg.wait,
          late: leg.late
        };
      });

      seq.forEach(function (x) {
        if (x.late > 0) {
          warnings.push(x.stop.label + ' arrives ' + Math.round(x.late) +
            ' min after its ' + fmtClock(x.stop.closeMin) + ' cut-off.');
        }
      });

      trips.push({
        index: gi + 1,
        stops: seq,
        miles: sim.miles,
        startMin: tripStart,
        endMin: sim.endMin,
        returnMin: sim.returnMin,
        bins: stops.reduce(function (a, s) { return a + s.bins; }, 0),
        weight: stops.reduce(function (a, s) { return a + s.weight; }, 0),
        savedMiles: Math.max(0, naiveSim.miles - sim.miles),
        savedMin: Math.max(0, naiveSim.endMin - sim.endMin)
      });

      totalMiles += sim.miles;
      // A second trip means coming back to reload.
      tripStart = sim.endMin + opts.depotLoadMin;
    });

    /* The crew's actual day: leave home, drive to the loading point, load, run
       the route, then drive home from the LAST STOP (not from the depot — nobody
       drives back to a field at the end of the day just to go home again). */
    var crewDay = null;
    if (cfg.crewBase && trips.length) {
      var first = trips[0];
      var last = trips[trips.length - 1];
      var lastStop = last.stops.length ? last.stops[last.stops.length - 1].stop : depot;

      var inMi = haversineMi(cfg.crewBase, depot) * opts.windingFactor;
      var outMi = haversineMi(lastStop, cfg.crewBase) * opts.windingFactor;
      var inMin = inMi / opts.avgSpeedMph * 60;
      var outMin = outMi / opts.avgSpeedMph * 60;

      // The route's own endMin includes a leg back to the depot; the crew doesn't
      // drive that on the final trip, so take it back out before adding the ride home.
      var routeEnd = last.endMin - last.returnMin;
      var leaveHome = first.startMin - opts.depotLoadMin - inMin;

      crewDay = {
        base: cfg.crewBase,
        leaveHome: leaveHome,
        homeAgain: routeEnd + outMin,
        deadheadMi: inMi + outMi,
        deadheadMin: inMin + outMin,
        inMi: inMi, outMi: outMi,
        totalMin: (routeEnd + outMin) - leaveHome,
        totalMiles: totalMiles - last.returnMin / 60 * opts.avgSpeedMph + inMi + outMi
      };

      // Deliberately no warnings about day length. The family has run this for
      // years and knows what a long Saturday feels like; the useful thing is the
      // number, not an opinion about it.
    }

    return {
      trips: trips,
      totalMiles: totalMiles,
      totalMin: trips.length ? trips[trips.length - 1].endMin - startMin : 0,
      crewDay: crewDay,
      warnings: warnings
    };
  }

  function fmtClock(mins) {
    // Round the total first. Rounding the remainder separately turns 13:59.7
    // into "1:60pm".
    var t = Math.round(mins);
    var h = Math.floor(t / 60), m = t % 60;
    var ap = h % 24 >= 12 ? 'pm' : 'am', hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ':' + String(m).padStart(2, '0') + ap;
  }

  var API = { plan: plan, haversineMi: haversineMi, DEFAULTS: DEFAULTS, fmtClock: fmtClock };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.HFRoute = API;
})(typeof window !== 'undefined' ? window : globalThis);
