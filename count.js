// Counts that Liquid Clock is used (1.42.0): each device adds one to a total at most once a month.
// It sends the app's name, the device's time zone (Float keeps only its country) and whether it's this
// device's first count. No id, nothing about the person or their clocks. The same rules as Metronome's
// src/count.js, which follow Float's docs/studio-v1.md.
//
// By itself, with an off switch in Settings, except where asking first is the law or the safer reading of
// it: a time zone in Europe, one we can't place, or a browser asking sites not to share (Global Privacy Control).
const COUNT = (() => {
    const HOST = 'liquidclock.bitscribbles.com';   // copies and test addresses never count
    const URL_ = 'https://sync.bitscribbles.com/v1/count';
    // Where European rules apply though the zone's name doesn't start with Europe/
    const EUROPE_TOO = new Set(['Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faeroe', 'Atlantic/Faroe', 'Atlantic/Jan_Mayen',
        'Atlantic/Madeira', 'Atlantic/Reykjavik', 'Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Africa/Ceuta',
        'America/Cayenne', 'America/Guadeloupe', 'America/Marigot', 'America/Martinique', 'Indian/Mayotte', 'Indian/Reunion']);
    const askFirst = (zone, gpc) => gpc || !/^(America|Africa|Antarctica|Asia|Atlantic|Australia|Indian|Pacific)\//.test(zone || '') || EUROPE_TOO.has(zone);
    // choice: 'on' | 'off' | null. told: the day the notice was first shown. tried: the last day we tried.
    function step({ ask, choice, told, sent, tried, today }) {
        if (choice === 'off') return null;
        if (choice !== 'on') {
            if (ask) return 'ask';
            if (!told || told >= today) return 'tell';     // never on the day they're told
        }
        return sent === today.slice(0, 7) || tried === today ? null : 'send';
    }
    if (EMBED) return { askFirst, step };   // a guest in another page never counts, shows or keeps anything

    const get = (k) => store.get('lc.count' + k), set = (k, v) => store.set('lc.count' + k, v);
    const been = () => !!(store.get('lc.welcomed') || store.get('lc.hinted'));   // past the welcome
    if (!get('.start')) set('.start', been() ? 'before' : 'new');   // a device that had the clock already isn't new
    let zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    const ask = askFirst(zone, navigator.globalPrivacyControl === true);
    const today = () => new Date().toISOString().slice(0, 10);

    async function run() {
        if (location.hostname !== HOST || document.visibilityState !== 'visible') return;
        const day = today();
        if (step({ ask, choice: get(''), told: get('.told'), sent: get('.month'), tried: get('.tried'), today: day }) !== 'send') return;
        set('.tried', day);
        if (get('.tried') !== day) return;   // nothing can be remembered here, so it would count again and again
        const first = get('.start') === 'new' && !get('.month');
        try {
            const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer',
                body: JSON.stringify({ app: 'liquid-clock', zone, first }) });
            if (r.status === 201) set('.month', day.slice(0, 7));
        } catch (e) { /* offline: another day */ }
    }

    const $ = (id) => document.getElementById(id), row = $('cntRow');
    const isOn = () => get('') === 'on' || (get('') !== 'off' && !ask);
    const draw = () => row.setAttribute('aria-checked', isOn());
    function choose(on) { set('', on ? 'on' : 'off'); $('cnt').hidden = true; draw(); if (on) run(); }
    row.onclick = () => choose(!isOn());
    $('cntWhen').textContent = ask ? 'If you say yes, once a month this device' : 'Once a month, this device';
    draw();

    // The notice, over the bottom of the clock, until it's answered
    if (ask) {
        $('cntT').textContent = 'Can we count this device?';
        $('cntP').textContent = 'We’d like to know how many devices run Liquid Clock, and in which countries. If you say yes, this one adds one to the total once a month. Nothing about you or your clocks.';
        $('cntY').textContent = 'Count me in'; $('cntN').textContent = 'No thanks'; $('cntY').className = '';
    }
    $('cntY').onclick = () => { choose(true); hub.focus({ preventScroll: true }); };
    $('cntN').onclick = () => { choose(false); hub.focus({ preventScroll: true }); };
    function card() {
        if (get('') || !been() || $('ob').classList.contains('open')) return;
        $('cnt').hidden = false;
        if (!ask && !get('.told')) set('.told', today());
    }
    setTimeout(card, 1200);
    new MutationObserver(card).observe($('ob'), { attributes: true, attributeFilter: ['class'] });   // once the welcome is closed

    run();
    document.addEventListener('visibilitychange', run);
    setInterval(run, 36e5);   // a clock can run for weeks without being opened again
    return { askFirst, step };
})();
