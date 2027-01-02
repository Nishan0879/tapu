// The look of Orla for the YouTube page: only the results, the video and its title. Advertisements stay.
module.exports = ({ bg = '#f4a5cf', ink = '13 20 32' } = {}) => `
html,body,ytd-app,#content.ytd-app,#page-manager,ytd-search,ytd-browse,ytd-watch-flexy{background:${bg}!important;--yt-spec-base-background:${bg};--yt-spec-raised-background:${bg};--yt-spec-text-primary:rgb(${ink});--yt-spec-text-secondary:rgb(${ink} / .74);--yt-spec-icon-inactive:rgb(${ink});--yt-spec-badge-chip-background:rgb(${ink} / .1);--yt-spec-10-percent-layer:rgb(${ink} / .14);font-family:"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif!important}
body *{font-family:inherit}
#masthead-container,ytd-masthead,#guide,tp-yt-app-drawer,ytd-mini-guide-renderer,#header.ytd-search,ytd-search-header-renderer,ytd-feed-filter-chip-bar-renderer,ytd-popup-container tp-yt-iron-overlay-backdrop{display:none!important}
#page-manager{margin:0!important}ytd-app{--ytd-masthead-height:0px;--ytd-toolbar-height:0px}
::-webkit-scrollbar{width:10px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgb(${ink} / .25);border-radius:5px;border:2px solid ${bg}}
/* results */
ytd-search #container.ytd-search,ytd-two-column-search-results-renderer,#primary.ytd-two-column-search-results-renderer{padding:0!important;margin:0!important;max-width:none!important;width:100%!important;min-width:0!important}
ytd-video-renderer{margin:0 0 12px!important}ytd-video-renderer #dismissible{gap:0}
ytd-video-renderer ytd-thumbnail{max-width:190px!important;min-width:190px!important;margin-right:16px!important}
ytd-video-renderer .metadata-snippet-container,ytd-video-renderer .metadata-snippet-container-one-line,ytd-video-renderer #expandable-metadata,ytd-video-renderer #badges,ytd-video-renderer #menu,ytd-video-renderer #buttons,ytd-reel-shelf-renderer,grid-shelf-view-model,ytd-horizontal-card-list-renderer,ytd-search yt-did-you-mean-renderer{display:none!important}
ytd-video-renderer #video-title{font-size:18px!important;line-height:1.25!important;font-weight:650!important}
/* video */
ytd-watch-flexy #columns{padding:0!important;margin:0!important;max-width:none!important}ytd-watch-flexy #primary{padding:0!important;margin:0!important;min-width:0!important}
ytd-watch-flexy #player{margin:0!important}ytd-watch-flexy #comments,ytd-watch-flexy #description,ytd-watch-flexy ytd-merch-shelf-renderer,ytd-watch-flexy #actions,ytd-watch-flexy #chat-container{display:none!important}
ytd-watch-flexy #title h1{font-size:20px!important;line-height:1.25!important}
`;
