// How people use the site: visits, clicks, scrolling and recordings, kept in PostHog through /ingest (next.config.ts). The token is public.
// Counted on the real site only, and never in an automated browser, one that asks not to be tracked, one that opened a page with ?me=1, or a frame: PostHog's heatmaps show the live page in one.
(() => {
  if (location.hostname !== 'rohanbalkondekar.com' || top !== self || navigator.webdriver || navigator.doNotTrack === '1' || navigator.globalPrivacyControl || /(^|; )me=1/.test(document.cookie)) return;
  // Addresses end before their ? or #, except for which video a YouTube link opens, and phone numbers never leave.
  const clean = text => text.replace(/(https?:\/\/(?:www\.youtube\.com\/watch\?v=[\w-]+|[^\s"\\?#]*))[^\s"\\]*/g, '$1').replace(/(wa\.me\/)\d+|\+\d[\d -]{7,}\d/g, '$1');
  const start = () => posthog.init('phc_zXvgLPNJzCPJ4QcqQQyhnuvft9MSt3cte4Dy8q4wPf4Z', {
    api_host: '/ingest', ui_host: 'https://us.posthog.com', defaults: '2026-08-30',
    persistence: 'localStorage', // no cookie, which would carry the address people arrived on
    mask_personal_data_properties: true, // Instagram, Facebook and LinkedIn number each click: only that there was a number is kept
    disable_surveys: true, disable_conversations: true, // the project is shared with VibeGrow, whose pop-ups must not open here
    scroll_root_selector: ['.screen', 'html'], // the agent log scrolls inside its own screen
    before_send(event) {
      if (event.event === '$snapshot') return event; // recordings are cleaned below, before they are packed
      const properties = event.properties = JSON.parse(clean(JSON.stringify(event.properties)));
      properties.tab = document.querySelector('.media-nav [aria-current]')?.textContent; // the tab open on the home page
      const end = document.querySelector('.return-page')?.getBoundingClientRect().right, { scrollLeft, clientWidth } = document.body;
      if (end && event.event === '$pageleave') { // a book post turns sideways, which PostHog would take for read to the end
        properties.$prev_pageview_max_content_percentage = properties.$prev_pageview_max_scroll_percentage = Math.min(1, (scrollLeft + clientWidth) / (scrollLeft + end));
      }
      return event;
    },
    enable_recording_console_log: false, // on for VibeGrow, but here it could only hold what other programs print
    session_recording: {
      maskAllInputs: true, recordHeaders: false, recordBody: false,
      maskTextSelector: '*', maskTextFn: (text, element) => element?.closest('#out') ? text.replace(/\S/g, '*') : clean(text), // #out repeats what was typed into the agent log
      maskAttributeFn: (name, value) => clean(value),
      maskCapturedNetworkRequestFn: request => ({ ...request, name: clean(request.name) }),
    },
  });
  // Once everything the reader sees has loaded, so a slow or blocked PostHog holds nothing up.
  addEventListener('load', () => document.head.append(
    Object.assign(document.createElement('meta'), { name: 'referrer', content: 'strict-origin' }), // or each request would name the page with its ?
    Object.assign(document.createElement('script'), { src: '/ingest/static/array.full.js', onload: start }),
  ));
})();
