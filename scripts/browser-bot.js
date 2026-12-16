// Dev-only browser automation helper. Injected into the preview page by Playwright
// to play full runs through the real DOM (clicks on cards, buttons and modals).
(() => {
  const B = {
    hist: [],
    buys: { jokers: 0, planets: 0, packs: 0, vouchers: 0 },
    rerolled: false,
    sleep(ms) { return new Promise((r) => setTimeout(r, ms)); },
    async frame() { await this.sleep(35); },
    el(action) { return document.querySelector(`[data-action="${action}"]`); },
    click(action) { const el = this.el(action); if (!el || el.disabled) return false; el.click(); return true; },
    async clickWhenEnabled(action, ms = 1000) {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        const el = this.el(action);
        if (el && !el.disabled) { el.click(); return true; }
        await this.sleep(25);
      }
      return false;
    },
    async waitFree() {
      for (let i = 0; i < 600; i++) {
        const st = window.__balatro.state;
        if (!st.busy && !st.score) return;
        if (st.score) { const b = this.el('skip-score'); if (b) b.click(); }
        await this.sleep(20);
      }
    },
    async selectIds(ids, scope) {
      const want = new Set(ids);
      const find = (id) => document.querySelector(`${scope} [data-card-id="${id}"]`);
      // Wait until the wanted cards exist in the DOM (the hand may still be redrawing).
      const t0 = performance.now();
      while (performance.now() - t0 < 800 && !ids.every((id) => find(id))) await this.sleep(30);
      for (const id of [...window.__balatro.state.run.selected]) {
        if (want.has(id)) continue;
        for (let k = 0; k < 12; k++) {
          const el = find(id); if (!el) break;
          el.click(); await this.sleep(30);
          if (!window.__balatro.state.run.selected.includes(id)) break;
        }
      }
      for (const id of ids) {
        if (window.__balatro.state.run.selected.includes(id)) continue;
        for (let k = 0; k < 12; k++) {
          const el = find(id);
          if (!el) { await this.sleep(30); continue; }
          el.click(); await this.sleep(30);
          if (window.__balatro.state.run.selected.includes(id)) break;
        }
      }
      return [...window.__balatro.state.run.selected];
    },
    combos(hand) {
      const out = [];
      const rec = (start, cur) => {
        if (cur.length >= 1) out.push([...cur]);
        if (cur.length === 5) return;
        for (let i = start; i < hand.length; i++) { cur.push(hand[i]); rec(i + 1, cur); cur.pop(); }
      };
      rec(0, []);
      return out;
    },
    bestPlay(run) {
      const G = window.__balatro.G;
      let best = null;
      for (const ids of this.combos(run.hand)) {
        const ev = G.evaluateHand(run, ids);
        const clone = JSON.parse(JSON.stringify(run));
        clone.selected = ids;
        const res = G.playHand(clone);
        if (res.ok && res.valid && (!best || res.score > best.score)) best = { ids, keep: ev.scoringIds || [], handId: ev.handId, score: res.score, name: res.displayName, outcome: res.outcome };
      }
      return best;
    },
    async playStep() {
      const st = window.__balatro.state, G = window.__balatro.G, run = st.run;
      const hand = [...run.hand];
      const best = this.bestPlay(run);
      const remaining = run.blind.target - run.roundScore;
      let mode = 'play';
      const behind = !best || best.score * run.handsLeft < remaining;
      const keepable = best ? best.keep.filter((id) => run.cards[id] && run.cards[id].enhancement !== 'stone') : [];
      const canImprove = best && keepable.length >= 1 && keepable.length <= 4 && keepable.length < hand.length;
      if (!best) mode = run.discardsLeft > 0 ? 'discard' : 'garbage';
      else if (run.discardsLeft > 0 && hand.length > 2 && (best.name === 'High Card' || (behind && canImprove && ['Pair', 'Two Pair', 'Three of a Kind', 'Four of a Kind'].includes(best.name)))) mode = 'discard';
      if (mode === 'discard') {
        const keep = new Set(best && behind ? keepable : (best && best.name === 'High Card' ? keepable : []));
        let outs = hand.filter((id) => !keep.has(id) && id !== run.forcedCard && !run.cards[id]?.faceDown);
        if (!outs.length) outs = hand.filter((id) => id !== run.forcedCard).slice(0, 1);
        outs = outs.slice(0, 5);
        if (outs.length) {
          const sel = await this.selectIds(outs, '.hand-fan');
          if (sel.length === outs.length && await this.clickWhenEnabled('discard-hand')) {
            await this.sleep(60);
            if (!window.__balatro.state.score && window.__balatro.state.run.phase === 'playing') return 'discard:' + outs.length + ' keep:' + [...keep].join(',');
          }
          await this.selectIds([], '.hand-fan');
        }
      }
      let ids = best ? best.ids : [];
      if (!best) ids = [hand.find((id) => id !== run.forcedCard) || hand[0]];
      if (run.forcedCard && !ids.includes(run.forcedCard)) ids = [run.forcedCard, ...ids.filter((i) => i !== run.forcedCard)].slice(-5);
      const sel = await this.selectIds(ids, '.hand-fan');
      if (!await this.clickWhenEnabled('play-hand')) return 'play-click-failed:' + sel.join(',');
      await this.sleep(60);
      const t = window.__balatro.state.toast;
      if (!window.__balatro.state.busy && !window.__balatro.state.score) return 'play-rejected:' + (t?.message || '?');
      return (mode === 'garbage' ? 'garbage' : 'play') + ':' + (best ? best.name + ' ' + best.score : '?') + ' [' + ids.length + ']';
    },
    async packStep() {
      const st = window.__balatro.state, r = st.run, G = window.__balatro.G, pack = r.pack;
      if (!pack) { this.click('pack-close'); await this.frame(); return 'pack-missing'; }
      const opts = pack.options.map((o, i) => ({ o, i })).filter((x) => !x.o.taken);
      if (pack.picksLeft <= 0 || !opts.length) {
        const el = this.el('pack-close');
        if (el) { el.click(); await this.frame(); return 'pack-closed'; }
      }
      let pick = null, bestRank = -1, needsIds = null;
      for (const { o, i } of opts) {
        let rank = 0, ids = null;
        if (o.kind === 'standard') rank = 6;
        else if (o.kind === 'joker') rank = G.canAddJoker(r, 'base') ? 5 : 1;
        else {
          const def = G.getConsumableDef({ kind: o.consumableKind, id: o.id });
          const t = def?.target || { min: 0, max: 0 };
          if (r.consumables.length >= G.consumableSlots(r)) rank = 1;
          else if (!t.min) rank = 4;
          else {
            const hand = [...r.hand].filter((id) => id !== r.forcedCard && r.cards[id] && r.cards[id].enhancement !== 'stone');
            if (hand.length >= t.min) { ids = hand.slice(0, Math.min(t.max, Math.max(t.min, 1))); rank = 3; }
            else rank = 1;
          }
        }
        if (rank > bestRank) { bestRank = rank; pick = { i, kind: o.kind, id: o.id }; needsIds = ids; }
      }
      if (!pick) { const c = this.el('pack-close'); if (c) c.click(); await this.frame(); return 'pack-none'; }
      if (needsIds) await this.selectIds(needsIds, '.pack-hand');
      const btn = document.querySelector(`.pack-options [data-action="pack-take"][data-index="${pick.i}"]`);
      if (!btn) return 'pack-no-btn';
      btn.click(); await this.frame();
      const after = window.__balatro.state;
      if (after.run.phase === 'pack' && after.toast?.type === 'error') {
        const msg = after.toast.message; const c = this.el('pack-close'); if (c) c.click(); await this.frame();
        return 'pack-err:' + pick.kind + ':' + pick.id + ':' + msg;
      }
      return 'pack-take:' + pick.kind + ':' + (pick.id || '') + (needsIds ? '+targets' : '') + (after.run.phase !== 'pack' ? ' (closed)' : '');
    },
    async shopStep() {
      const st = window.__balatro.state, r = st.run, G = window.__balatro.G, shop = r.shop;
      if (!shop) return 'shop-missing';
      const jSlots = G.jokerSlots(r), cSlots = G.consumableSlots(r);
      const cards = shop.cards || [];
      for (let i = 0; i < cards.length; i++) {
        const o = cards[i]; if (!o) continue;
        const price = G.offerPrice(r, o);
        if (o.kind === 'joker' && r.jokers.length < jSlots && price <= 7 && r.money - price >= 0) {
          const btn = document.querySelector(`[data-action="buy-shop-card"][data-index="${i}"]`);
          if (btn && !btn.disabled) { btn.click(); await this.frame(); this.buys.jokers++; return 'buy-joker:' + o.id + ':' + price; }
        }
        if (o.kind !== 'joker' && o.consumableKind === 'planet' && r.consumables.length < cSlots && price <= 5 && r.money - price >= 3) {
          const btn = document.querySelector(`[data-action="buy-shop-card"][data-index="${i}"]`);
          if (btn && !btn.disabled) { btn.click(); await this.frame(); this.buys.planets++; return 'buy-planet:' + o.id + ':' + price; }
        }
      }
      const packs = shop.packs || [];
      const packPref = { arcana: 5, spectral: 4, buffoon: 3, celestial: 2, standard: 1 };
      const packOrder = packs.map((o, i) => ({ o, i })).filter((x) => x.o).sort((a, b) => (packPref[b.o.type] || 0) - (packPref[a.o.type] || 0));
      for (const { o, i } of packOrder) {
        const price = G.offerPrice(r, o);
        if (this.buys.packs < 10 && r.money - price >= 5) {
          const btn = document.querySelector(`[data-action="buy-pack"][data-index="${i}"]`);
          if (btn && !btn.disabled) { btn.click(); await this.frame(); this.buys.packs++; return 'buy-pack:' + o.type + '-' + o.size + ':' + price; }
        }
      }
      const vOffers = r.voucherOffers || [];
      for (let i = 0; i < vOffers.length; i++) {
        const id = vOffers[i]; const price = G.voucherPrice(r, id);
        if (this.buys.vouchers < 6 && r.money - price >= 6) {
          const btn = document.querySelector(`[data-action="buy-voucher"][data-index="${i}"]`);
          if (btn && !btn.disabled) { btn.click(); await this.frame(); this.buys.vouchers++; return 'buy-voucher:' + id + ':' + price; }
        }
      }
      const planets = r.consumables.filter((c) => c.kind === 'planet');
      if (planets.length && !st.modal) {
        const p = planets[0];
        const el = document.querySelector(`.consumable-bar [data-action="open-consumable"][data-uid="${p.uid}"]`) || document.querySelector(`[data-action="open-consumable"][data-uid="${p.uid}"]`);
        if (el) {
          el.click();
          if (await this.clickWhenEnabled('use-consumable', 800)) { await this.frame(); return 'use-planet:' + p.id; }
          await this.clickWhenEnabled('close-modal', 300); await this.frame();
          return 'planet-modal-closed';
        }
      }
      if (!this.rerolled && r.money >= G.currentRerollCost(r) + 10) {
        const btn = this.el('reroll-shop');
        if (btn && !btn.disabled) { btn.click(); await this.frame(); this.rerolled = true; return 'reroll-shop'; }
      }
      if (await this.clickWhenEnabled('next-round')) { await this.frame(); return 'next-round'; }
      return 'shop-stuck';
    },
    async step() {
      await this.waitFree();
      const s = window.__balatro.state, r = s.run;
      if (!r) return 'no-run';
      if (s.modal) {
        const mt = s.modal.type;
        if (mt === 'cashout') return 'need-cashout';
        if (mt === 'victory') return 'victory';
        if (mt === 'gameover') return 'gameover';
        const c = this.el('close-modal'); if (c) c.click(); await this.frame();
        return 'closed-modal:' + mt;
      }
      if (r.phase === 'blind-select') {
        const ok = await this.clickWhenEnabled('start-blind'); await this.frame();
        return ok ? 'start-blind' : 'start-blind-failed:' + (s.toast?.message || '');
      }
      if (r.phase === 'playing') return await this.playStep();
      if (r.phase === 'pack') return await this.packStep();
      if (r.phase === 'shop') return await this.shopStep();
      return 'phase:' + r.phase;
    },
  };
  window.__bot = B;
})();
