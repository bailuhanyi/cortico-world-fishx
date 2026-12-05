const styles = `
.fx-panel .fx-preset-list{margin:8px 0}.fx-panel .fx-preset-list .fx-row{gap:3px}.fx-panel .fx-presets input,.fx-panel .fx-add-form textarea{width:100%;min-width:0;font:inherit;padding:8px;border:1px solid #bacbe5;border-radius:9px;color:var(--fx-ink);background:white}.fx-panel .fx-add-form textarea{min-height:90px;resize:vertical}.fx-panel .fx-export-choices{display:grid;gap:8px;margin:14px 0}
.fx-panel{--fx-bg:#f5f7fb;--fx-card:#fff;--fx-ink:#192b3d;--fx-muted:#617386;--fx-line:#dce4ed;--fx-brand:#1459d9;--fx-soft:#eaf1ff;--fx-good:#087e64;--fx-bad:#b43140;color:var(--fx-ink);font:14px/1.65 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;background:var(--fx-bg);border-radius:18px;padding:28px;box-sizing:border-box;min-width:0;color-scheme:light}
.fx-panel *{box-sizing:border-box}.fx-panel h1,.fx-panel h2,.fx-panel h3,.fx-panel p{margin:0}.fx-panel button,.fx-panel summary{font:inherit}.fx-panel button{cursor:pointer}.fx-panel button:disabled{cursor:not-allowed;opacity:.55}.fx-panel button:focus-visible,.fx-panel summary:focus-visible,.fx-panel [tabindex]:focus-visible{outline:3px solid #4285ff;outline-offset:3px}.fx-panel [hidden]{display:none!important}.fx-panel .fx-head,.fx-panel .fx-row,.fx-panel .fx-section-head{display:flex;align-items:center;gap:12px}.fx-panel .fx-head,.fx-panel .fx-section-head{justify-content:space-between}.fx-panel .fx-head{align-items:flex-start;margin-bottom:22px}.fx-panel .fx-eyebrow{font-size:11px;letter-spacing:.17em;font-weight:750;color:var(--fx-brand);margin-bottom:6px}.fx-panel h1{font-size:30px;line-height:1.3;font-weight:760;letter-spacing:-.03em}.fx-panel h2{font-size:17px;line-height:1.5}.fx-panel h3{font-size:15px}.fx-panel .fx-muted{color:var(--fx-muted)}.fx-panel .fx-small{font-size:12px}.fx-panel .fx-intro{margin-top:8px;max-width:600px;color:var(--fx-muted)}.fx-panel .fx-button{border:1px solid var(--fx-line);border-radius:10px;background:var(--fx-card);color:var(--fx-ink);padding:8px 13px;line-height:1.5;white-space:nowrap}.fx-panel .fx-button:hover:enabled{background:#f0f4fc;border-color:#bacbe5}.fx-panel .fx-primary{border-color:transparent;background:var(--fx-brand);color:white;font-weight:700;padding:12px 22px;box-shadow:0 5px 14px #1459d922}.fx-panel .fx-primary:hover:enabled{background:#104bb9;border-color:transparent}.fx-panel .fx-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(270px,1fr);gap:20px;align-items:start}.fx-panel .fx-stack{display:grid;gap:20px;min-width:0}.fx-panel .fx-card{background:var(--fx-card);border:1px solid var(--fx-line);border-radius:14px;padding:20px;min-width:0}.fx-panel .fx-hero{background:linear-gradient(120deg,#e9f1ff,#f8fbff);border-color:#ccdcf8}.fx-panel .fx-hero h2{font-size:22px;letter-spacing:-.02em}.fx-panel .fx-hero p{margin:8px 0 16px;color:var(--fx-muted)}.fx-panel .fx-hero-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.fx-panel .fx-section-head{margin-bottom:16px;align-items:flex-start;flex-wrap:wrap}.fx-panel .fx-badge{display:inline-flex;gap:4px;align-items:center;font-size:11px;font-weight:650;border:1px solid var(--fx-line);border-radius:6px;padding:2px 7px;color:var(--fx-muted);background:#f5f7fa;max-width:100%;overflow-wrap:anywhere}.fx-panel .fx-badge.fx-good{color:var(--fx-good);background:#e7f6ef;border-color:#bde8d7}.fx-panel .fx-badge.fx-bad{color:var(--fx-bad);background:#fff0f1;border-color:#f0cbd0}.fx-panel .fx-sports{display:grid;gap:10px}.fx-panel .fx-sport{display:flex;align-items:center;gap:12px;border:1px solid var(--fx-line);border-radius:11px;padding:13px}.fx-panel .fx-sport-info{flex:1;min-width:0}.fx-panel .fx-sport-title{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.fx-panel .fx-tag{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:#48627c;background:#edf3f9;padding:1px 6px;border-radius:5px;overflow-wrap:anywhere}.fx-panel .fx-sport-desc{font-size:12px;color:var(--fx-muted);margin-top:4px}.fx-panel .fx-status{font-size:12px;color:var(--fx-muted);white-space:pre-wrap;overflow-wrap:anywhere}.fx-panel .fx-error{border:1px solid #edc6cb;border-radius:10px;background:#fff3f4;color:var(--fx-bad);padding:10px 13px;margin-bottom:16px;white-space:pre-wrap;overflow-wrap:anywhere}.fx-panel .fx-empty{border:1px dashed #ccd8e6;border-radius:10px;background:#fafcff;padding:22px 16px;text-align:center;color:var(--fx-muted);font-size:13px}.fx-panel .fx-field{margin-top:17px;min-width:0}.fx-panel .fx-label{font-size:11px;letter-spacing:.02em;font-weight:700;color:var(--fx-muted);margin-bottom:6px}.fx-panel .fx-text{white-space:pre-wrap;overflow-wrap:anywhere}.fx-panel .fx-caption{font-size:16px;line-height:1.8}.fx-panel .fx-prompt{font:12px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:210px;overflow:auto;background:#f4f7fb;border:1px solid #e4ebf3;padding:12px;border-radius:9px;margin:0}.fx-panel .fx-field-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px}.fx-panel .fx-field-head .fx-label{margin:0}.fx-panel .fx-copy{font-size:11px;padding:3px 8px}.fx-panel .fx-meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:17px}.fx-panel .fx-meta-cell{background:#f6f8fb;border-radius:8px;padding:10px;min-width:0}.fx-panel .fx-note{font-size:12px;color:var(--fx-muted);padding:12px 14px;border-left:3px solid #b6c9e8;background:#f5f8fe;margin-top:16px;border-radius:0 7px 7px 0;white-space:pre-wrap;overflow-wrap:anywhere}.fx-panel .fx-image-box{margin-top:16px;min-width:0}.fx-panel .fx-preview{display:block;width:100%;padding:0;border:1px solid var(--fx-line);border-radius:10px;background:#f4f7fb;overflow:hidden;text-align:left}.fx-panel .fx-preview img{display:block;width:100%;height:210px;object-fit:contain;background:#edf2f7}.fx-panel .fx-preview span{display:block;font-size:11px;color:var(--fx-muted);padding:6px 10px}.fx-panel .fx-image-empty{display:grid;place-items:center;min-height:125px;background:repeating-linear-gradient(135deg,#f6f8fb,#f6f8fb 9px,#f2f5f9 9px,#f2f5f9 18px);border:1px dashed #ccd8e6;border-radius:10px;padding:18px;text-align:center;color:var(--fx-muted);font-size:12px}.fx-panel .fx-image-empty .fx-button{margin-top:10px;font-size:12px}.fx-panel .fx-history{display:grid;gap:10px}.fx-panel .fx-history-item{border:1px solid var(--fx-line);border-radius:10px;overflow:hidden}.fx-panel .fx-history-item summary{cursor:pointer;padding:12px 13px;overflow-wrap:anywhere}.fx-panel .fx-history-item summary .fx-muted{margin-left:8px;font-size:11px}.fx-panel .fx-history-body{padding:0 13px 14px;border-top:1px solid #edf1f6}.fx-panel .fx-history-body .fx-caption{font-size:13px}.fx-panel .fx-history-body .fx-preview img{height:150px}.fx-panel .fx-fixed{font-size:12px;color:var(--fx-muted);line-height:1.8}.fx-panel .fx-fixed strong{color:var(--fx-ink);display:block;margin-bottom:5px;font-size:13px}.fx-panel .fx-viewer{position:fixed;inset:0;z-index:1000;background:#102038e8;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px;gap:12px}.fx-panel .fx-viewer img{display:block;max-width:100%;max-height:calc(100dvh - 140px);object-fit:contain;border-radius:6px}.fx-panel .fx-viewer-bar{display:flex;align-items:center;justify-content:space-between;gap:20px;width:min(100%,1000px);color:#fff}.fx-panel .fx-viewer-bar span{overflow-wrap:anywhere}.fx-panel .fx-viewer .fx-button{background:#fff;color:var(--fx-ink)}.fx-panel .fx-notice{font-size:12px;color:var(--fx-muted);min-height:20px;margin-top:12px;white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:900px){.fx-panel{padding:18px}.fx-panel .fx-grid{grid-template-columns:1fr}.fx-panel .fx-card{padding:17px}.fx-panel h1{font-size:26px}}@media(max-width:460px){.fx-panel{padding:12px;border-radius:10px}.fx-panel .fx-head{gap:8px}.fx-panel .fx-meta{grid-template-columns:1fr}.fx-panel .fx-sport{align-items:flex-start;flex-wrap:wrap}.fx-panel .fx-sport-info{min-width:150px}.fx-panel .fx-primary{width:100%}.fx-panel .fx-hero-actions{display:block}.fx-panel .fx-hero-actions .fx-status{margin-top:10px}.fx-panel .fx-viewer{padding:14px}.fx-panel .fx-card{padding:14px}}
.fx-panel .fx-selectors{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}.fx-panel .fx-selectors label{display:grid;gap:5px;flex:1;min-width:180px;color:var(--fx-muted);font-size:12px}.fx-panel select{width:100%;font:inherit;color:var(--fx-ink);background:white;border:1px solid #bacbe5;border-radius:9px;padding:10px;min-width:0}.fx-panel select:focus-visible{outline:3px solid #4285ff;outline-offset:3px}.fx-panel .fx-collection{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.fx-panel .fx-postcard{padding:15px;border:1px solid var(--fx-line);border-radius:12px;background:#fafcff;overflow-wrap:anywhere}.fx-panel .fx-postcard.fx-collected{background:linear-gradient(145deg,#eef7ff,#fff);border-color:#abcce9;box-shadow:0 3px 10px #1459d90a}.fx-panel .fx-postcard h3{margin:8px 0}.fx-panel .fx-postcard .fx-preview img{height:130px;object-fit:cover}.fx-panel .fx-progress{display:grid;gap:12px;margin-top:14px}.fx-panel progress{width:100%;height:10px;accent-color:var(--fx-brand);display:block;margin-top:5px}.fx-panel .fx-story{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.fx-panel .fx-prompt-toggle>summary{cursor:pointer;color:var(--fx-brand);padding:6px 0}.fx-panel .fx-souvenirs{display:grid;gap:10px;margin-top:14px}
@media(max-width:460px){.fx-panel .fx-collection{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.fx-panel *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
.fx-panel .fx-season{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;padding:10px 12px;border:1px solid #cfe0f5;border-radius:10px;background:linear-gradient(120deg,#e8f5ff,#fff)}
.fx-panel .fx-season-copy{min-width:0}.fx-panel .fx-season-copy strong{display:block;color:var(--fx-brand)}.fx-panel .fx-season-copy span{display:block;color:var(--fx-muted);font-size:12px}.fx-panel .fx-season select{width:auto;min-width:150px}
.fx-panel .fx-location-preview{margin-top:8px;padding:8px 10px;border-radius:8px;background:#f4f8ff;border-left:3px solid #8fb9ea}.fx-panel .fx-location-preview strong{display:block}.fx-panel .fx-location-preview span{display:block;color:var(--fx-muted);font-size:12px}
.fx-panel .fx-location-tools{margin-top:10px}.fx-panel .fx-location-tools summary{cursor:pointer;color:var(--fx-brand);font-weight:650}.fx-panel .fx-location-form{display:grid;gap:8px;margin-top:8px;padding:10px;background:var(--fx-soft);border-radius:10px}.fx-panel .fx-location-form label{display:grid;gap:3px;color:var(--fx-muted);font-size:12px}.fx-panel .fx-location-form input,.fx-panel .fx-location-form textarea{width:100%;font:inherit;padding:7px;border:1px solid #bacbe5;border-radius:8px;background:#fff;color:var(--fx-ink)}.fx-panel .fx-location-form textarea{min-height:62px;resize:vertical}.fx-panel .fx-location-list{display:grid;gap:6px;margin-top:8px}.fx-panel .fx-location-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 8px;background:#fff;border:1px solid var(--fx-line);border-radius:8px}.fx-panel .fx-location-row span{min-width:0;overflow-wrap:anywhere}.fx-panel .fx-pack-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.fx-panel .fx-import-dialog{padding:10px;border:1px solid #cfe0f5;border-radius:10px;background:#fff}.fx-panel .fx-import-dialog textarea{width:100%;min-height:110px;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;padding:8px;border:1px solid #bacbe5;border-radius:8px}.fx-panel .fx-import-modes{display:flex;gap:14px;flex-wrap:wrap;margin:8px 0;font-size:12px;color:var(--fx-muted)}
.fx-panel{padding:16px}.fx-panel .fx-head{position:sticky;top:0;z-index:10;align-items:center;flex-wrap:wrap;background:var(--fx-bg);padding:8px 0;margin-bottom:8px;gap:8px}.fx-panel h1{font-size:20px;white-space:nowrap}.fx-panel .fx-capsules{display:flex;gap:6px;flex-wrap:wrap;flex:1}.fx-panel .fx-capsules .fx-badge{border-radius:999px;padding:4px 9px}.fx-panel .fx-help{position:relative}.fx-panel .fx-help summary{cursor:pointer;padding:4px 10px}.fx-panel .fx-help p{position:absolute;right:0;top:32px;width:260px;padding:14px;background:white;border:1px solid var(--fx-line);border-radius:10px;box-shadow:0 8px 24px #192b3d22}.fx-panel .fx-tabs,.fx-panel .fx-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.fx-panel .fx-tabs .fx-button{border-radius:999px}.fx-panel [aria-selected=true],.fx-panel [aria-pressed=true]{background:var(--fx-brand);color:white;border-color:var(--fx-brand)}.fx-panel .fx-grid{grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);gap:14px}.fx-panel .fx-stack{gap:12px}.fx-panel .fx-card{padding:14px}.fx-panel .fx-receipt{position:sticky;top:16px;max-height:calc(100dvh - 32px);overflow:auto;scroll-margin-top:100px}.fx-panel .fx-section-head{margin-bottom:10px}.fx-panel .fx-daily{display:block;width:100%;white-space:normal;text-align:left;border-color:#abcce9;background:linear-gradient(120deg,#e9f1ff,#fff);padding:12px}.fx-panel .fx-daily strong{display:block;font-size:15px}.fx-panel .fx-daily .fx-badge{margin-left:8px}.fx-panel .fx-selectors{margin:0;gap:8px;align-items:end}.fx-panel .fx-selectors label{min-width:100px}.fx-panel select{padding:7px}.fx-panel .fx-primary{padding:8px 12px}.fx-panel .fx-hero-actions{gap:6px;margin-top:6px}.fx-panel .fx-filters .fx-button{padding:4px 10px;border-radius:999px;font-size:12px}.fx-panel .fx-sports{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fx-panel .fx-sport{position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:6px;padding:9px;min-height:92px}.fx-panel .fx-sport h3{font-size:13px}.fx-panel .fx-sport-title{gap:4px}.fx-panel .fx-sport .fx-button{font-size:12px;padding:3px 8px}.fx-panel .fx-count{font-size:10px;color:var(--fx-brand)}.fx-panel .fx-journal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}.fx-panel .fx-album,.fx-panel .fx-souvenir-card{grid-column:1/-1}.fx-panel .fx-collection,.fx-panel .fx-achievements,.fx-panel .fx-souvenirs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.fx-panel .fx-achievements{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:10px}.fx-panel .fx-postcard{padding:10px}.fx-panel .fx-postcard h3{margin:4px 0}.fx-panel .fx-field{margin-top:10px}.fx-panel .fx-caption{font-size:14px;line-height:1.6}.fx-panel .fx-note{margin-top:8px;padding:8px 10px}.fx-panel .fx-story{margin-top:8px}.fx-panel .fx-new-achievement{animation:fx-pop .35s ease-out}.fx-panel .fx-history{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}.fx-panel .fx-history-item{padding:10px}.fx-panel .fx-history-body{border:0;padding:0}.fx-panel .fx-history .fx-field{margin-top:6px}.fx-panel .fx-history .fx-caption{font-size:13px}.fx-panel .fx-viewer-bar{flex-wrap:wrap;gap:10px}.fx-panel .fx-viewer-notice{color:white;max-width:1000px}.fx-panel .fx-preview img{height:190px}.fx-panel .fx-image-box{margin-top:10px}.fx-panel .fx-notice:empty{display:none}.fx-panel .fx-receipt .fx-meta{margin-top:8px}.fx-panel .fx-receipt .fx-meta-cell{padding:6px}
.fx-panel .fx-add-toggle{margin-left:auto}.fx-panel .fx-add-form{display:grid;gap:10px;margin-bottom:14px;background:var(--fx-soft)}.fx-panel .fx-add-form label{display:grid;gap:4px;font-size:12px;color:var(--fx-muted)}.fx-panel .fx-add-form input{width:100%;min-width:0;font:inherit;padding:8px;border:1px solid #bacbe5;border-radius:9px;color:var(--fx-ink);background:white}.fx-panel input:focus-visible{outline:3px solid #4285ff;outline-offset:3px}.fx-panel .fx-delete{color:var(--fx-bad)}
.fx-panel .fx-draw-modal{position:fixed;inset:0;z-index:900;background:#102038a8;display:grid;place-items:center;padding:16px}.fx-panel .fx-draw-dialog{width:min(100%,680px);max-height:90dvh;overflow:auto;background:white;border-radius:14px;padding:20px;box-shadow:0 18px 50px #10203844}.fx-panel .fx-draw-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}.fx-panel .fx-draw-fields label{display:grid;gap:5px;margin-top:12px;color:var(--fx-muted);font-size:12px}.fx-panel .fx-draw-fields input,.fx-panel .fx-draw-fields textarea{width:100%;min-width:0;font:inherit;padding:8px;border:1px solid #bacbe5;border-radius:8px;color:var(--fx-ink);background:white}.fx-panel .fx-draw-fields textarea{min-height:140px;resize:vertical;grid-column:1/-1}.fx-panel .fx-draw-mode-fields{grid-column:1/-1}.fx-panel .fx-draw-footer{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:16px}.fx-panel .fx-draw-status{margin-top:10px;min-height:20px;color:var(--fx-muted);white-space:pre-wrap}.fx-panel .fx-draw-status.fx-good{color:var(--fx-good)}.fx-panel .fx-draw-status.fx-bad{color:var(--fx-bad)}
@keyframes fx-pop{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
@media(max-width:900px){.fx-panel .fx-grid{grid-template-columns:1fr}.fx-panel .fx-receipt{position:static;max-height:none;overflow:visible}.fx-panel .fx-collection,.fx-panel .fx-souvenirs{grid-template-columns:repeat(3,minmax(0,1fr))}.fx-panel .fx-history{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.fx-panel{padding:10px}.fx-panel .fx-journal,.fx-panel .fx-history{grid-template-columns:1fr}.fx-panel .fx-collection,.fx-panel .fx-souvenirs{grid-template-columns:repeat(2,minmax(0,1fr))}.fx-panel .fx-selectors{flex-wrap:wrap}.fx-panel .fx-primary{width:100%}.fx-panel .fx-sport-info{min-width:0}.fx-panel .fx-tabs .fx-button{font-size:12px;padding:6px 9px}}
.fx-panel[data-season="spring"]{--fx-brand:#d55788;--fx-soft:#fff0f6;--fx-bg:#fff8fb;--fx-line:#f1d5e2}.fx-panel[data-season="summer"]{--fx-brand:#087eb5;--fx-soft:#e8f7ff;--fx-bg:#f4fbff;--fx-line:#c9e5f2}.fx-panel[data-season="autumn"]{--fx-brand:#b76620;--fx-soft:#fff4e5;--fx-bg:#fffaf3;--fx-line:#efd8bb}.fx-panel[data-season="winter"]{--fx-brand:#386fc2;--fx-soft:#eaf4ff;--fx-bg:#f5faff;--fx-line:#cddff5}.fx-panel[data-season="off"]{--fx-brand:#1459d9}
.fx-map-card{overflow:hidden}.fx-map{display:block;width:100%;height:auto;min-height:220px;border:1px solid var(--fx-line);border-radius:12px;background:linear-gradient(#e8f5ff,#f9fcff)}.fx-map-grid{stroke:#9bc2df;stroke-width:.35;opacity:.45}.fx-map-land{fill:#cfe5d5;stroke:#8ab69a;stroke-width:1}.fx-map-point{cursor:pointer;stroke:#fff;stroke-width:1.5}.fx-map-point.fx-visited{fill:#ffb52e;filter:drop-shadow(0 0 5px #ff9d00)}.fx-map-point.fx-unvisited{fill:#a8c5d8}.fx-map-point:focus{outline:none;stroke:#1459d9;stroke-width:3}.fx-map-detail{margin-top:9px;padding:9px 11px;border-left:3px solid var(--fx-brand);background:var(--fx-soft);border-radius:0 8px 8px 0;min-height:42px}.fx-map-detail strong{display:block}.fx-map-detail span{display:block;color:var(--fx-muted);font-size:12px}.fx-search{flex:1;min-width:190px;border:1px solid #bacbe5;border-radius:999px;padding:8px 13px;font:inherit;color:var(--fx-ink)}.fx-filter-capsules{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.fx-filter-capsules .fx-button{border-radius:999px;padding:5px 10px}.fx-expeditions{display:grid;gap:8px;margin-bottom:12px}.fx-expedition{border:1px solid var(--fx-line);border-radius:11px;padding:11px;background:linear-gradient(120deg,var(--fx-soft),var(--fx-card))}.fx-expedition-head{display:flex;justify-content:space-between;gap:8px;align-items:center}.fx-expedition-stops{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}.fx-expedition-stop{font-size:11px;padding:3px 7px;border-radius:999px;background:#edf3f9;color:var(--fx-muted)}.fx-expedition-stop.fx-done{background:#d9f3e8;color:var(--fx-good)}.fx-pack-select{min-width:180px}.fx-stamp{float:right;transform:rotate(-8deg);border:2px solid #315d88;border-radius:50%;width:72px;height:72px;display:grid;place-items:center;text-align:center;color:#315d88;font:9px/1.15 ui-monospace,monospace;opacity:.78;background:repeating-radial-gradient(circle,#fff0 0 7px,#315d8844 8px 9px)}.fx-reactions{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}.fx-postcard .fx-stamp{width:56px;height:56px;font-size:8px}.fx-postcard-wall{position:relative}
.fx-panel .fx-heatmap{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:16px;padding:12px;background:var(--fx-soft);border-radius:12px}.fx-panel .fx-heat-grid{display:grid;grid-template-columns:repeat(12,14px);grid-template-rows:repeat(7,14px);grid-auto-flow:column;gap:4px;margin-top:8px}.fx-panel .fx-heat-cell{border-radius:3px;background:var(--fx-card);border:1px solid var(--fx-line)}.fx-panel .fx-heat-cell[data-level="1"]{background:color-mix(in srgb,var(--fx-brand) 30%,var(--fx-card))}.fx-panel .fx-heat-cell[data-level="2"]{background:color-mix(in srgb,var(--fx-brand) 60%,var(--fx-card))}.fx-panel .fx-heat-cell[data-level="3"]{background:var(--fx-brand)}.fx-panel .fx-heat-copy{flex:1;min-width:180px}
.fx-panel .fx-history.fx-history-list{grid-template-columns:1fr}.fx-panel .fx-history-controls{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.fx-panel .fx-history-wall{grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:18px;padding:4px}.fx-panel .fx-polaroid{padding:12px 12px 22px;border:1px solid var(--fx-line);background:var(--fx-card);box-shadow:0 5px 14px #192b3d14;overflow-wrap:anywhere;min-width:0}.fx-panel .fx-polaroid .fx-image-box{margin:0 0 12px}.fx-panel .fx-polaroid .fx-preview{border-radius:2px}.fx-panel .fx-polaroid .fx-preview img{height:180px;object-fit:cover}.fx-panel .fx-paper{min-height:150px;padding:22px;display:grid;place-items:center;background:linear-gradient(135deg,var(--fx-soft),var(--fx-bg));color:var(--fx-brand);margin-bottom:12px;white-space:pre-wrap}.fx-panel .fx-polaroid .fx-caption{margin-top:10px;white-space:pre-wrap}.fx-panel .fx-mood{margin-top:8px;border-radius:999px;background:var(--fx-soft);color:var(--fx-brand)}
.fx-panel .fx-collection-overview,.fx-panel .fx-location-catalog{grid-column:1/-1}.fx-panel .fx-rings{display:flex;gap:20px;flex-wrap:wrap;margin-top:10px}.fx-panel .fx-ring-item{display:flex;align-items:center;gap:8px}.fx-panel .fx-ring{width:64px;height:64px;flex:none}.fx-panel .fx-ring-track{stroke:var(--fx-line)}.fx-panel .fx-ring-value{stroke:var(--fx-brand);transform:rotate(-90deg);transform-origin:40px 40px}.fx-panel .fx-locked{background:var(--fx-soft);border-style:dashed}.fx-panel .fx-silhouette{width:52px;height:48px;display:block;background:var(--fx-muted);opacity:.3;clip-path:polygon(50% 0,65% 24%,92% 30%,78% 58%,84% 100%,50% 80%,16% 100%,22% 58%,8% 30%,35% 24%);margin-bottom:8px}.fx-panel .fx-clue{color:var(--fx-muted);font-size:12px;margin-top:8px}
`;

const weatherOptions = [['sunny-morning', '澄澈晨光'], ['golden-sunset', '黄金日落'], ['misty-breeze', '薄雾微风'], ['starry-twilight', '星夜微光']];
const gearOptions = [['basic-suit', '专业运动服', '初始解锁'], ['action-cam', '运动相机', '游玩 3 次'], ['drone-wide', '广角航拍', '游玩 6 次或任一域 Lv.2'], ['aurora-paint', '荧光涂装护具', '游玩 10 次']];
const domains = [['air', '空中'], ['water', '水上'], ['snow', '冰雪'], ['rock', '岩壁'], ['park', '场地']];
const outcomes = { great: '惊艳发挥', steady: '平稳完成', funny: '可爱小插曲' };
const outcomeXP = { great: 25, steady: 20, funny: 15 };
const seasonOptions = [['auto', '自动（按日期）'], ['off', '关闭季节活动'], ['spring', '春·樱风晴空'], ['summer', '夏·碧海逐浪'], ['autumn', '秋·枫谷穿行'], ['winter', '冬·极光雪原']];

function mount(ctx) {
  const { root, signal } = ctx;
  if (!root || !signal || typeof ctx.invoke !== 'function') {
    throw new Error('FishX 面板需要 root、signal 和 invoke。');
  }
  if (signal.aborted) return () => {};
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  let disposed = false;
  let playing = false;
  let refreshing = false;
  let changingSports = false;
  let state = null;
  let historyItems = null;
  let historyNotice = '';
  let historyView = 'list';
  let composingJourney = false;
  let journeyEntries = [];
  const journeyLoads = new Set();
  let currentReceipt = null;
  let receiptRecord = null;
  let previousRecord = null;
  let receiptDryRun = false;
  let polling = null;
  const sessionStories = new Map();
  const imageCache = new Map();
  let stateSequence = 0;
  let renderSequence = 0;
  let viewerReturnFocus = null;
  let viewerOpen = false;
  let viewerEntry = null;
  let viewerVersion = 0;
  let category = '';
  let albumFilter = 'all';
  let selectedSportId = '';
  let seasonOverride = null;
  let editingLocationId = '';
  let quickSearch = '';
  let quickFilter = 'all';
  let selectedMapLocationId = '';
  let selectedPackItemId = '';
  const panelId = `fishx-${Math.random().toString(36).slice(2)}`;
  const objectURLs = new Set();
  const subscriptions = new Set();
  const listeners = (target, type, handler, options = {}) => {
    const settings = { ...options, signal };
    target.addEventListener(type, handler, settings);
    subscriptions.add({ target, type, handler, settings });
  };
  function withinPanel(target) {
    for (let current = target; current; current = current.parentNode) {
      if (current === panel) return true;
    }
    return false;
  }
  function releaseDetachedListeners(all = false) {
    for (const subscription of subscriptions) {
      if (!all && withinPanel(subscription.target)) continue;
      subscription.target.removeEventListener(subscription.type, subscription.handler, subscription.settings);
      subscriptions.delete(subscription);
    }
  }
  const active = () => !disposed && !signal.aborted;
  const text = (value) => value == null ? '' : typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
  const field = (value, fallback = '未提供') => text(value).trim() || fallback;
  const node = (tag, className, content) => {
    const result = doc.createElement(tag);
    if (className) result.className = className;
    if (content != null) result.textContent = String(content);
    return result;
  };
  const button = (label, handler, className = '') => {
    const result = node('button', `fx-button ${className}`, label);
    result.type = 'button';
    if (handler) listeners(result, 'click', handler);
    return result;
  };
  const badge = (label, tone = '') => node('span', `fx-badge ${tone}`, label);
  const empty = (label) => node('div', 'fx-empty', label);
  const getError = (error) => text(error?.message) || text(error?.error?.message) || text(error?.error) || text(error) || '请求失败，请重试。';
  const call = async (action, args = [], binary = false) => {
    try {
      const method = binary ? 'invokeBinary' : 'invoke';
      if (typeof ctx[method] !== 'function') throw new Error(`当前宿主未提供 ${method}。`);
      const result = await ctx[method](action, args);
      if (result?.ok === false) throw new Error(getError(result));
      return result;
    } catch (error) {
      showError(`${action} 调用失败：${getError(error)}`);
      throw error;
    }
  };
  const post = async (action, payload = {}) => {
    try {
      const result = typeof ctx.post === 'function' ? await ctx.post(action, payload) : await ctx.invoke(action, [payload]);
      if (result?.ok === false) throw new Error(getError(result));
      return result;
    } catch (error) {
      showError(`${action} 调用失败：${getError(error)}`);
      throw error;
    }
  };

  const style = node('style');
  style.textContent = styles;
  const panel = node('section', 'fx-panel');
  panel.setAttribute('aria-label', '玩一次 · 青空极限运动');
  const heading = node('header', 'fx-head');
  const headingText = node('div');
  headingText.append(node('h1', '', '青空极限运动'));
  const capsules = node('div', 'fx-capsules');
  const refreshButton = button('刷新', () => refresh());
  const help = node('details', 'fx-help');
  const helpSummary = node('summary', '', '?');
  helpSummary.setAttribute('aria-label', '玩法说明');
  help.append(helpSummary, node('p', 'fx-small', '选运动积累熟练度、印章与纪念品。每日挑战首次完成奖励双倍 XP 与纪念品。照片挂接后一分钟内自动更新，放大照片可保存明信片。'));
  const drawSettingsButton = button('🎨 出图设置', () => openDrawSettings());
  heading.append(headingText, capsules, refreshButton, drawSettingsButton, help);
  const drawModal = node('div', 'fx-draw-modal');
  drawModal.hidden = true;
  const drawDialog = node('section', 'fx-draw-dialog');
  drawDialog.setAttribute('role', 'dialog');
  drawDialog.setAttribute('aria-modal', 'true');
  drawDialog.setAttribute('aria-label', '出图设置');
  const drawFields = node('div', 'fx-draw-fields');
  const drawField = (label, control) => { const wrapper = node('label', '', label); wrapper.append(control); return wrapper; };
  const drawMode = node('select', 'fx-draw-mode');
  [['delegate', '委派其他插件'], ['api', '直连云端生图 API'], ['local', '本地 ComfyUI'], ['none', '纯文字不出图']].forEach(([value, label]) => drawMode.append(option(value, label)));
  drawFields.append(drawField('出图模式', drawMode));
  const delegateFields = node('div', 'fx-draw-mode-fields fx-draw-delegate');
  delegateFields.append(node('p', 'fx-small', '纯文字模式可留空；如需委派请在插件设置页填写 fishxDrawTool'));
  const apiFields = node('div', 'fx-draw-mode-fields fx-draw-api');
  const apiProtocol = node('select', 'fx-draw-api-protocol');
  [['openai-images', 'OpenAI Images'], ['openai-chat', 'OpenAI Chat'], ['gemini', 'Gemini']].forEach(([value, label]) => apiProtocol.append(option(value, label)));
  const apiBaseUrl = node('input', 'fx-draw-api-base-url'); apiBaseUrl.type = 'url';
  const apiKey = node('input', 'fx-draw-api-key'); apiKey.type = 'password'; apiKey.autocomplete = 'new-password';
  const clearApiKeyLabel = node('label', 'fx-draw-clear-key');
  const clearApiKey = node('input'); clearApiKey.type = 'checkbox';
  clearApiKeyLabel.append(clearApiKey, node('span', '', '清除已存 Key'));
  const apiModel = node('input', 'fx-draw-api-model'); apiModel.type = 'text';
  const apiSize = node('input', 'fx-draw-api-size'); apiSize.type = 'text'; apiSize.placeholder = '1024x1024';
  apiFields.append(drawField('协议', apiProtocol), drawField('API Base URL', apiBaseUrl), drawField('API Key', apiKey), clearApiKeyLabel, drawField('模型', apiModel), drawField('尺寸', apiSize));
  const localFields = node('div', 'fx-draw-mode-fields fx-draw-local');
  const localProtocol = node('select', 'fx-draw-local-protocol');
  localProtocol.append(option('comfyui', 'ComfyUI'), option('sdwebui', 'SD WebUI (Automatic1111 / Forge)'));
  const comfyUrl = node('input', 'fx-draw-comfy-url'); comfyUrl.type = 'url'; comfyUrl.placeholder = 'http://127.0.0.1:8188';
  const comfyNegative = node('input', 'fx-draw-comfy-negative'); comfyNegative.type = 'text';
  const comfyWorkflow = node('textarea', 'fx-draw-comfy-workflow');
  comfyWorkflow.placeholder = '留空使用内置默认工作流；支持粘贴 ComfyUI Save (API Format) JSON，自动识别 KSampler 或 {{prompt}} 占位符';
  const sdwebuiFields = node('div', 'fx-sdwebui-fields');
  const sdwebuiUrl = node('input', 'fx-draw-sdwebui-url'); sdwebuiUrl.type = 'url'; sdwebuiUrl.placeholder = 'http://127.0.0.1:7860';
  const sdwebuiSampler = node('input', 'fx-draw-sdwebui-sampler'); sdwebuiSampler.type = 'text';
  const sdwebuiSteps = node('input', 'fx-draw-sdwebui-steps'); sdwebuiSteps.type = 'number';
  const sdwebuiCfg = node('input', 'fx-draw-sdwebui-cfg'); sdwebuiCfg.type = 'number';
  const sdwebuiNegative = node('input', 'fx-draw-sdwebui-negative'); sdwebuiNegative.type = 'text';
  sdwebuiFields.append(drawField('SD WebUI URL', sdwebuiUrl), drawField('Sampler', sdwebuiSampler), drawField('Steps', sdwebuiSteps), drawField('CFG', sdwebuiCfg), drawField('Negative prompt', sdwebuiNegative));
  localFields.append(drawField('本地协议', localProtocol), drawField('ComfyUI URL', comfyUrl), drawField('负向词', comfyNegative), drawField('工作流', comfyWorkflow), sdwebuiFields);
  drawFields.append(delegateFields, apiFields, localFields);
  const drawStatus = node('div', 'fx-draw-status'); drawStatus.setAttribute('role', 'status');
  const drawFooter = node('div', 'fx-draw-footer');
  const drawTestButton = button('测试连通性', () => testDrawConnection());
  const drawSaveButton = button('保存设置', () => saveDrawSettings());
  const drawCloseButton = button('关闭', () => { drawModal.hidden = true; });
  drawFooter.append(drawTestButton, drawSaveButton, drawCloseButton);
  drawDialog.append(node('h2', '', '🎨 出图设置'), drawFields, drawStatus, drawFooter);
  drawModal.append(drawDialog);
  listeners(drawMode, 'change', syncDrawMode);
  listeners(localProtocol, 'change', syncDrawMode);
  listeners(drawModal, 'click', event => { if (event.target === drawModal) drawModal.hidden = true; });
  panel.append(drawModal);
  function syncDrawMode() {
    delegateFields.hidden = drawMode.value !== 'delegate';
    apiFields.hidden = drawMode.value !== 'api';
    localFields.hidden = drawMode.value !== 'local';
    sdwebuiFields.hidden = drawMode.value !== 'local' || localProtocol.value !== 'sdwebui';
  }
  function openDrawSettings() {
    const config = state?.drawConfig ?? {};
    drawMode.value = config.mode || 'none';
    apiProtocol.value = config.apiProtocol || 'openai-images';
    apiBaseUrl.value = text(config.apiBaseUrl);
    apiKey.value = '';
    apiKey.placeholder = config.hasApiKey ? `已保存（${text(config.apiKeyMasked)}），留空保持不变` : '输入 API Key';
    clearApiKey.checked = false;
    clearApiKey.disabled = !config.hasApiKey;
    apiModel.value = text(config.apiModel);
    apiSize.value = text(config.apiSize);
    comfyUrl.value = text(config.comfyUrl) || 'http://127.0.0.1:8188';
    comfyNegative.value = text(config.comfyNegative);
    comfyWorkflow.value = text(config.comfyWorkflow);
    localProtocol.value = config.localProtocol || 'comfyui';
    sdwebuiUrl.value = text(config.sdwebuiUrl) || 'http://127.0.0.1:7860';
    sdwebuiSampler.value = text(config.sdwebuiSampler) || 'DPM++ 2M';
    sdwebuiSteps.value = text(config.sdwebuiSteps) || '24';
    sdwebuiCfg.value = text(config.sdwebuiCfg) || '7';
    sdwebuiNegative.value = text(config.sdwebuiNegative);
    drawStatus.textContent = '';
    drawStatus.className = 'fx-draw-status';
    syncDrawMode();
    drawModal.hidden = false;
  }
  function drawConfigPayload() {
    const config = { mode: drawMode.value, apiProtocol: apiProtocol.value,
      apiBaseUrl: apiBaseUrl.value.trim(), apiModel: apiModel.value.trim(), apiSize: apiSize.value.trim(),
      comfyUrl: comfyUrl.value.trim(), comfyWorkflow: comfyWorkflow.value, comfyNegative: comfyNegative.value,
      localProtocol: localProtocol.value, sdwebuiUrl: sdwebuiUrl.value.trim(), sdwebuiSampler: sdwebuiSampler.value.trim(),
      sdwebuiSteps: sdwebuiSteps.value.trim(), sdwebuiCfg: sdwebuiCfg.value.trim(), sdwebuiNegative: sdwebuiNegative.value };
    if (apiKey.value) config.apiKey = apiKey.value;
    if (clearApiKey.checked) config.clearApiKey = true;
    return config;
  }
  async function testDrawConnection() {
    drawTestButton.disabled = true;
    drawStatus.textContent = '正在测试连通性…';
    drawStatus.className = 'fx-draw-status';
    try {
      const result = await call('testDrawConnection', [drawConfigPayload()]);
      drawStatus.textContent = result?.message || (result?.ok ? '连接成功' : '连接失败');
      drawStatus.className = `fx-draw-status ${result?.ok ? 'fx-good' : 'fx-bad'}`;
    } catch (error) {
      drawStatus.textContent = getError(error);
      drawStatus.className = 'fx-draw-status fx-bad';
    } finally { drawTestButton.disabled = false; }
  }
  async function saveDrawSettings() {
    drawSaveButton.disabled = true;
    drawStatus.textContent = '正在保存设置…';
    drawStatus.className = 'fx-draw-status';
    try {
      await call('saveDrawConfig', [drawConfigPayload()]);
      const saved = await refresh(true);
      if (!saved) throw new Error('设置已保存，但状态刷新失败');
      drawModal.hidden = true;
      notice.textContent = '出图设置已保存';
    } catch (error) {
      drawStatus.textContent = getError(error);
      drawStatus.className = 'fx-draw-status fx-bad';
    } finally { drawSaveButton.disabled = false; }
  }
  const errorBox = node('div', 'fx-error');
  errorBox.hidden = true;
  errorBox.setAttribute('role', 'alert');
  const grid = node('div', 'fx-grid');
  const left = node('div', 'fx-stack');
  const dailyButton = button('', () => play(state?.dailyChallenge?.sportId, state?.dailyChallenge), 'fx-daily');
  dailyButton.hidden = true;
  const hero = node('section', 'fx-card fx-hero');
  const seasonBanner = node('div', 'fx-season');
  const seasonCopy = node('div', 'fx-season-copy');
  const seasonTitle = node('strong', '', '季节活动读取中…');
  const seasonHint = node('span', '', '');
  seasonCopy.append(seasonTitle, seasonHint);
  const seasonSelect = node('select', 'fx-season-select');
  seasonSelect.setAttribute('aria-label', '季节开关');
  seasonSelect.append(...seasonOptions.map(([id, label]) => option(id, label)));
  seasonBanner.append(seasonCopy, seasonSelect);
  const heroActions = node('div', 'fx-hero-actions');
  const selectors = node('div', 'fx-selectors');
  function selector(label, className) {
    const wrapper = node('label', '', label);
    const select = node('select', className);
    select.setAttribute('aria-label', label);
    wrapper.append(select);
    selectors.append(wrapper);
    return select;
  }
  function option(value, label, disabled = false) {
    const item = node('option', '', label);
    item.value = value;
    item.disabled = disabled;
    return item;
  }
  const weatherSelect = selector('天气时段', 'fx-weather-select');
  weatherSelect.append(option('', '随机'), ...weatherOptions.map(([id, name]) => option(id, name)));
  const gearSelect = selector('装备 / 镜头', 'fx-gear-select');
  gearSelect.append(option('', '随机'));
  const sportSelect = selector('\u5f53\u524d\u8fd0\u52a8', 'fx-sport-select');
  sportSelect.append(option('', '\u8bf7\u9009\u62e9\u8fd0\u52a8'));
  listeners(sportSelect, 'change', () => { selectedSportId = sportSelect.value; syncLocationSelector(); });
  const locationSelect = selector('目的地', 'fx-location-select');
  locationSelect.append(option('', '随机目的地'));
  const locationPreview = node('div', 'fx-location-preview');
  locationPreview.setAttribute('aria-live', 'polite');
  selectors.append(locationPreview);
  listeners(locationSelect, 'change', () => {
    const location = selectedLocation();
    locationPreview.replaceChildren();
    if (location) locationPreview.append(node('strong', '', `📍 ${location.name} · ${location.region}`), node('span', '', location.scenery));
  });
  const playButton = button('随机玩一次', () => play(), 'fx-primary');
  const packSelect = selector('随身小物', 'fx-pack-select');
  packSelect.append(option('', '不携带随身小物'));
  listeners(packSelect, 'change', () => { selectedPackItemId = packSelect.value; });
  const moodSelect = selector('轻量心情', 'fx-mood-select');
  moodSelect.append(option('', '不指定心情'));
  const presetSection = node('div', 'fx-field fx-presets');
  const presetList = node('div', 'fx-filter-capsules fx-preset-list');
  const presetControls = node('div', 'fx-selectors');
  const presetLabel = node('label', '', '预设名称（最多 6 组）');
  const presetName = node('input', 'fx-preset-name');
  presetName.type = 'text';
  presetName.maxLength = 24;
  presetLabel.append(presetName);
  const savePresetButton = button('存为预设', () => changePreset('savePreset'), 'fx-copy');
  const presetStatus = node('p', 'fx-notice fx-preset-status');
  presetStatus.setAttribute('role', 'status');
  presetControls.append(presetLabel, savePresetButton);
  presetSection.append(node('div', 'fx-label', '行囊预设组合'), presetList, presetControls, presetStatus);
  const actionStatus = node('div', 'fx-status', '正在读取状态…');
  actionStatus.setAttribute('role', 'status');
  actionStatus.setAttribute('aria-live', 'polite');
  selectors.append(playButton);
  heroActions.append(actionStatus);
  const configStatus = node('div', 'fx-status fx-small');
  hero.append(seasonBanner, selectors, presetSection, heroActions, configStatus);
  const sportsCard = node('section', 'fx-card');
  const sportsHeader = node('div', 'fx-section-head');
  const sportsTitle = node('h2', '', '运动清单');
  const sportsSource = badge('等待 state');
  sportsHeader.append(sportsTitle, sportsSource);
  const sportsList = node('div', 'fx-sports');
  sportsList.append(empty('正在加载服务端运动清单…'));
  const quickSearchInput = node('input', 'fx-search');
  quickSearchInput.type = 'search';
  quickSearchInput.placeholder = '搜索运动、标签或地标…';
  quickSearchInput.setAttribute('aria-label', '搜索运动、标签或地标');
  listeners(quickSearchInput, 'input', () => { quickSearch = quickSearchInput.value.trim().toLocaleLowerCase(); renderSports(); releaseDetachedListeners(); });
  const quickFilters = node('div', 'fx-filter-capsules');
  [['all', '全部'], ['unvisited', '未打卡'], ['daily', '每日悬赏'], ['skilled', '高熟练度']].forEach(([id, label]) => {
    const filter = button(label, () => { quickFilter = id; renderSports(); releaseDetachedListeners(); });
    filter.dataset.quickFilter = id;
    quickFilters.append(filter);
  });
  const expeditionSection = node('section', 'fx-expeditions');
  const sportFilters = node('div', 'fx-filters');
  sportFilters.setAttribute('aria-label', '运动分类');
  [['', '全部'], ...domains].forEach(([id, name]) => {
    const filter = button(name, () => {
      category = id;
      renderSports();
      releaseDetachedListeners();
    });
    filter.dataset.category = id;
    sportFilters.append(filter);
  });
  const addForm = node('form', 'fx-card fx-add-form');
  addForm.hidden = true;
  addForm.setAttribute('id', `${panelId}-add-sport`);
  const addToggle = button('+ 添加运动', () => {
    addForm.hidden = !addForm.hidden;
    addToggle.setAttribute('aria-expanded', String(!addForm.hidden));
    if (!addForm.hidden) customFields.name.focus();
  }, 'fx-add-toggle');
  addToggle.setAttribute('aria-expanded', 'false');
  addToggle.setAttribute('aria-controls', `${panelId}-add-sport`);
  sportFilters.append(addToggle);
  const customFields = {};
  const templateButtons = node('div', 'fx-filter-capsules fx-sport-templates');
  const sportTemplates = [
    { label: '水上极限模板', id: 'ocean-wakeboard', name: '海湾尾波滑水', domain: 'water', tag: '逐浪', scene: '清澈海湾里，小蓝鲸少女在教练陪同下体验尾波滑水，远处帆影与白色浪花相映。', pose: '双膝微屈保持平衡，双手稳握牵引把手，小鲸尾轻轻扬起。', props: '救生衣、头盔、尾波滑水板、牵引绳', light: '通透晨光映亮海面，青蓝色水波泛着柔和银光。', captions: '把今天的勇气寄给浪花。\n小鲸尾和海风打了个招呼。\n稳稳滑过的水面，都是闪亮的回忆。' },
    { label: '城市跑酷模板', id: 'city-parkour', name: '天台跑酷练习', domain: 'park', tag: '城市律动', scene: '设有护栏与软垫的专业天台训练场，小蓝鲸少女在教练指导下练习低矮障碍跨越，城市天际线铺在远方。', pose: '轻盈跨过低矮软垫，手臂自然舒展，落点清晰可见。', props: '防滑运动鞋、护膝、护腕、训练软垫', light: '温暖的午后光线掠过楼宇，柔和阴影勾勒动作。', captions: '城市的节拍藏在轻轻的脚步里。\n今天又跨过了一点点胆怯。\n小鲸尾记住了这阵天台的风。' },
    { label: '极地雪原模板', id: 'aurora-snowkite', name: '极光雪地风筝', domain: 'snow', tag: '雪原追光', scene: '极光下的平坦雪原训练区，小蓝鲸少女在专业指导下体验雪地风筝，远方冰川泛着淡蓝光泽。', pose: '重心平稳，双手轻握控制杆，风筝牵引着缓缓滑行。', props: '保暖滑雪服、头盔、雪镜、滑雪板、安全释放风筝系统', light: '淡绿色极光与冷蓝月光交织，雪面反射细碎星光。', captions: '把一片极光收进雪白的口袋。\n小鲸尾在雪地画下今天的快乐。\n慢慢滑行，也能追上心里的光。' },
  ];
  sportTemplates.forEach(template => templateButtons.append(button(template.label, () => {
    Object.entries(customFields).forEach(([key, input]) => { input.value = template[key] ?? (key === 'caption' ? template.captions.split('\n')[0] : ''); });
    customFields.name.focus();
  })));
  addForm.append(templateButtons);
  [['id', '模板 ID（保存时自动生成新 ID）'], ['name', '运动名称（必填）'], ['domain', '运动域'], ['tag', '标签（选填）'], ['scene', '一句话场景描述（选填）'], ['pose', '动作姿态（选填）'], ['props', '装备 / 道具（选填）'], ['light', '光线（选填）'], ['caption', '一句话专属吐槽（选填）'], ['captions', '完整文案（选填，每行一条，共 3 条；优先于单句吐槽）']].forEach(([key, label]) => {
    const wrapper = node('label', '', label);
    const input = node(key === 'domain' ? 'select' : key === 'captions' ? 'textarea' : 'input', `fx-custom-${key}`);
    input.name = key;
    input.setAttribute('aria-label', label);
    if (key === 'domain') {
      input.append(...domains.map(([id, name]) => option(id, name)));
      input.value = 'park';
    } else {
      input.type = 'text';
      if (key === 'name') input.required = true;
    }
    customFields[key] = input;
    wrapper.append(input);
    addForm.append(wrapper);
  });
  const addSubmit = button('添加到运动清单', null, 'fx-add-submit');
  addSubmit.type = 'submit';
  addForm.append(node('p', 'fx-small fx-muted', '名称最多 30 字；未填写的内容会自动补全。'), addSubmit);
  listeners(addForm, 'submit', event => {
    event.preventDefault();
    const payload = Object.fromEntries(Object.entries(customFields).map(([key, input]) => [key, input.value.trim()]));
    if (payload.captions) {
      payload.captions = payload.captions.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
      if (payload.captions.length !== 3 || new Set(payload.captions).size !== 3) {
        showError('完整文案须填写 3 条不同的非空文本，每行一条。');
        customFields.captions.focus();
        return;
      }
    } else delete payload.captions;
    if (!payload.name || [...payload.name].length > 30) {
      showError('运动名称必填且不能超过 30 字。');
      customFields.name.focus();
      return;
    }
    return changeSport('addSport', payload);
  });
  const sportNotice = node('div', 'fx-notice');
  sportNotice.setAttribute('role', 'status');
  sportNotice.setAttribute('aria-live', 'polite');
  const packActions = node('div', 'fx-pack-actions');
  const exportButton = button('导出运动包', () => openExportPack());
  const importButton = button('导入运动包', () => { importDialog.hidden = !importDialog.hidden; });
  packActions.append(exportButton, importButton);
  const exportModal = node('div', 'fx-draw-modal fx-export-modal');
  exportModal.hidden = true;
  const exportDialog = node('section', 'fx-draw-dialog fx-export-dialog');
  exportDialog.setAttribute('role', 'dialog');
  exportDialog.setAttribute('aria-modal', 'true');
  exportDialog.setAttribute('aria-label', '精选单包导出');
  const exportChoices = node('div', 'fx-export-choices');
  const exportStatus = node('p', 'fx-notice');
  exportStatus.setAttribute('role', 'status');
  const closeExport = () => { exportModal.hidden = true; exportButton.focus(); };
  const exportSubmit = button('导出所选运动', () => exportPack(), 'fx-export-submit');
  exportDialog.append(node('h2', '', '精选单包导出'), node('p', 'fx-small fx-muted', '选择自定义运动或带有自定义地标的运动。'), exportChoices, exportStatus, exportSubmit, button('取消', closeExport));
  exportModal.append(exportDialog);
  listeners(exportModal, 'keydown', event => { if (event.key === 'Escape') { event.preventDefault(); closeExport(); } });
  const importDialog = node('div', 'fx-import-dialog');
  importDialog.hidden = true;
  const importInput = node('input', 'fx-import-file');
  importInput.type = 'file';
  importInput.accept = 'application/json,.json';
  importInput.setAttribute('aria-label', '选择运动包 JSON 文件');
  const importText = node('textarea', 'fx-import-text');
  importText.setAttribute('aria-label', '粘贴运动包 JSON');
  importText.placeholder = '也可以直接粘贴导出的 JSON';
  const importModes = node('div', 'fx-import-modes');
  const skipMode = node('label');
  const skipRadio = node('input');
  skipRadio.type = 'radio'; skipRadio.name = `${panelId}-conflict`; skipRadio.value = 'skip'; skipRadio.checked = true;
  skipMode.append(skipRadio, node('span', '', '跳过冲突 (skip)'));
  const overwriteMode = node('label');
  const overwriteRadio = node('input');
  overwriteRadio.type = 'radio'; overwriteRadio.name = `${panelId}-conflict`; overwriteRadio.value = 'overwrite';
  overwriteMode.append(overwriteRadio, node('span', '', '覆盖同名 (overwrite)'));
  importModes.append(skipMode, overwriteMode);
  const importSubmit = button('确认导入', () => importPack(), 'fx-primary');
  importDialog.append(importInput, importText, importModes, importSubmit);
  const locationTools = node('details', 'fx-location-tools');
  const locationSummary = node('summary', '', '管理地标 / 添加或编辑风景');
  const locationForm = node('form', 'fx-location-form');
  const locationIdInput = node('input', 'fx-location-id');
  locationIdInput.placeholder = '地点 ID（英文小写，如 blue-lagoon）';
  locationIdInput.setAttribute('aria-label', '地点 ID');
  const locationNameInput = node('input', 'fx-location-name');
  locationNameInput.placeholder = '地点名称';
  locationNameInput.setAttribute('aria-label', '地点名称');
  const locationRegionInput = node('input', 'fx-location-region');
  locationRegionInput.placeholder = '地区';
  locationRegionInput.setAttribute('aria-label', '地区');
  const locationSceneryInput = node('textarea', 'fx-location-scenery');
  locationSceneryInput.placeholder = '一句话风景描述';
  locationSceneryInput.setAttribute('aria-label', '风景描述');
  const locationSave = button('保存地标', null, 'fx-primary');
  locationSave.type = 'submit';
  locationForm.append(...[['地点 ID', locationIdInput], ['地点名称', locationNameInput], ['地区', locationRegionInput], ['风景描述', locationSceneryInput]].map(([label, input]) => { const wrapper = node('label', '', label); wrapper.append(input); return wrapper; }), locationSave);
  const locationList = node('div', 'fx-location-list');
  locationTools.append(locationSummary, locationForm, locationList);
  listeners(locationForm, 'submit', event => { event.preventDefault(); saveLocation(); });
  sportsCard.append(sportsHeader, quickSearchInput, quickFilters, expeditionSection, sportFilters, packActions, exportModal, importDialog, addForm, locationTools, sportNotice, sportsList);
  const receiptCard = node('section', 'fx-card fx-receipt');
  receiptCard.setAttribute('aria-label', '本次回执');
  const receiptHead = node('div', 'fx-section-head');
  const receiptTitle = node('h2', '', '本次回执');
  const receiptBadge = badge('尚未执行');
  receiptBadge.setAttribute('role', 'status');
  receiptHead.append(receiptTitle, receiptBadge);
  const receiptBody = node('div', 'fx-receipt-body');
  receiptBody.append(empty('点击「随机玩一次」或指定一项运动，回执将在这里显示。'));
  receiptCard.append(receiptHead, receiptBody);
  const historyCard = node('section', 'fx-card');
  const heatmap = node('section', 'fx-heatmap');
  const historyHead = node('div', 'fx-section-head');
  const historyCount = badge('0 条');
  const locationHistoryProgress = badge('\u5730\u6807 0 / 0');
  historyHead.append(node('h2', '', '最近历史记录'), historyCount, locationHistoryProgress);
  const historyBody = node('div', 'fx-history');
  historyBody.append(empty('正在读取历史…'));
  const historyControls = node('div', 'fx-history-controls');
  historyControls.setAttribute('role', 'group');
  historyControls.setAttribute('aria-label', '时间线视图');
  [['list', '紧凑列表'], ['wall', '明信片墙']].forEach(([id, label]) => {
    const toggle = button(label, () => {
      historyView = id;
      renderHistory(renderSequence);
      releaseDetachedListeners();
    });
    toggle.dataset.historyView = id;
    historyControls.append(toggle);
  });
  const journeyButton = button('合成近期长图', () => saveJourney(), 'fx-save-journey');
  const journeyNotice = node('p', 'fx-notice fx-journey-notice');
  journeyNotice.setAttribute('role', 'status');
  historyControls.append(journeyButton);
  historyCard.append(heatmap, historyHead, historyControls, journeyNotice, historyBody);
  const growthCard = node('section', 'fx-card fx-growth');
  const personalityCard = node('section', 'fx-card fx-personality');
  const achievementCard = node('section', 'fx-card');
  achievementCard.append(node('h2', '', '里程碑成就勋章柜'));
  const achievementBody = node('div', 'fx-achievements');
  achievementCard.append(achievementBody);
  const albumCard = node('section', 'fx-card fx-album');
  const albumHead = node('div', 'fx-section-head');
  const albumCount = badge('已解锁 0 / 0');
  albumHead.append(node('h2', '', '运动印章图鉴'), albumCount);
  const albumFilters = node('div', 'fx-filters');
  albumFilters.setAttribute('aria-label', '印章筛选');
  [['all', '全部'], ['unlocked', '已解锁'], ['locked', '未解锁']].forEach(([id, name]) => {
    const filter = button(name, () => { albumFilter = id; render(); });
    filter.dataset.filter = id;
    albumFilters.append(filter);
  });
  const albumBody = node('div', 'fx-collection');
  albumCard.append(albumHead, albumFilters, albumBody);
  const souvenirCard = node('section', 'fx-card fx-souvenir-card');
  souvenirCard.append(node('h2', '', '纪念品陈列柜'));
  const souvenirBody = node('div', 'fx-souvenirs');
  souvenirCard.append(souvenirBody);
  left.append(dailyButton, hero, sportsCard);
  grid.append(left, receiptCard);
  const journal = node('div', 'fx-journal');
  const collectionOverview = node('section', 'fx-card fx-collection-overview');
  const locationCatalog = node('section', 'fx-card fx-location-catalog');
  locationCatalog.append(node('h2', '', '地标图鉴'));
  const locationCatalogBody = node('div', 'fx-collection');
  locationCatalog.append(locationCatalogBody);
  const mapCard = node('section', 'fx-card fx-map-card');
  mapCard.append(node('h2', '', '世界足迹地图'), node('p', 'fx-small fx-muted', '选择航点查看运动、地区与风景。'));
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'fx-map');
  svg.setAttribute('viewBox', '0 0 1000 500');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', '世界运动地标互动地图');
  const mapGrid = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  mapGrid.setAttribute('class', 'fx-map-grid');
  for (let x = 100; x < 1000; x += 100) { const line = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', `M${x} 0V500`); line.setAttribute('class', 'fx-map-grid'); mapGrid.append(line); }
  for (let y = 50; y < 500; y += 50) { const line = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', `M0 ${y}H1000`); line.setAttribute('class', 'fx-map-grid'); mapGrid.append(line); }
  svg.append(mapGrid);
  const landShapes = ['M95 106 130 70 208 57 250 83 289 78 320 116 300 155 264 171 250 211 209 229 178 208 156 172 121 161Z', 'M247 238 278 252 293 296 283 341 262 378 245 348 231 307Z', 'M415 92 454 74 490 90 523 80 557 109 550 139 512 145 485 173 450 158 424 131Z', 'M481 183 526 172 557 202 574 252 558 307 533 352 507 326 494 274 470 235Z', 'M559 104 615 78 683 82 730 104 788 96 841 126 859 160 830 185 779 171 745 194 704 177 665 202 624 182 593 152Z', 'M736 276 783 264 829 284 842 319 816 347 776 338 747 314Z'];
  landShapes.forEach(d => { const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d); path.setAttribute('class', 'fx-map-land'); svg.append(path); });
  const mapPoints = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
  mapPoints.setAttribute('class', 'fx-map-points');
  svg.append(mapPoints);
  const mapDetail = node('div', 'fx-map-detail');
  mapDetail.setAttribute('aria-live', 'polite');
  mapDetail.textContent = '选择地图航点，查看地标详情。';
  mapCard.append(svg, mapDetail);
  const journalIntro = node('div', 'fx-stack');
  journalIntro.append(personalityCard, growthCard);
  journal.append(collectionOverview, mapCard, journalIntro, achievementCard, albumCard, locationCatalog, souvenirCard);
  const tabs = node('div', 'fx-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', '青空分舱');
  const tabPanels = [grid, journal, historyCard];
  const tabButtons = ['出发玩一次', '青空手账 · 图鉴与成就', '足迹时间线'].map((label, index) => {
    const tab = button(label, () => selectTab(index));
    tab.setAttribute('role', 'tab');
    tab.setAttribute('id', `${panelId}-tab-${index}`);
    tab.setAttribute('aria-controls', `${panelId}-pane-${index}`);
    const pane = tabPanels[index];
    pane.setAttribute('role', 'tabpanel');
    pane.setAttribute('id', `${panelId}-pane-${index}`);
    pane.setAttribute('aria-labelledby', `${panelId}-tab-${index}`);
    pane.tabIndex = 0;
    listeners(tab, 'keydown', (event) => {
      const target = event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
      if (target === null) return;
      event.preventDefault();
      selectTab(target);
      tabButtons[target].focus();
    });
    tabs.append(tab);
    return tab;
  });
  function selectTab(index) {
    tabButtons.forEach((tab, position) => {
      tab.setAttribute('aria-selected', String(position === index));
      tab.tabIndex = position === index ? 0 : -1;
      tabPanels[position].hidden = position !== index;
    });
  }
  selectTab(0);
  const notice = node('div', 'fx-notice');
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  const viewer = node('div', 'fx-viewer');
  viewer.hidden = true;
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', '图片放大预览');
  const viewerBar = node('div', 'fx-viewer-bar');
  const viewerLabel = node('span');
  const closeViewerButton = button('关闭预览', () => closeViewer());
  const savePostcardButton = button('保存明信片', () => savePostcard(), 'fx-save-postcard');
  viewerBar.append(viewerLabel, closeViewerButton, savePostcardButton);
  const viewerNotice = node('div', 'fx-viewer-notice');
  viewerNotice.setAttribute('role', 'status');
  const viewerImage = node('img');
  viewerImage.alt = '运动图片放大预览';
  viewer.append(viewerBar, viewerImage, viewerNotice);
  panel.append(heading, errorBox, tabs, ...tabPanels, notice, viewer);
  root.replaceChildren(style, panel);

  function showError(message) {
    if (!active()) return;
    if (!message) {
      errorBox.textContent = '';
      errorBox.hidden = true;
      return;
    }
    const messages = errorBox.hidden ? [] : errorBox.textContent.split('\n');
    if (!messages.includes(message)) messages.push(message);
    errorBox.textContent = messages.slice(-8).join('\n');
    errorBox.hidden = false;
  }
  function setBusy() {
    const busy = playing || refreshing || changingSports;
    const disabled = busy || !state || !sportsFrom(state).length;
    playButton.disabled = disabled;
    refreshButton.disabled = busy;
    addToggle.disabled = busy || !state;
    addSubmit.disabled = busy || !state;
    Object.values(customFields).forEach(input => { input.disabled = busy; });
    templateButtons.querySelectorAll('button').forEach(item => { item.disabled = busy || !state; });
    presetList.querySelectorAll('button').forEach(item => { item.disabled = busy || !state; });
    presetName.disabled = busy || !state;
    savePresetButton.disabled = busy || !state || (state.presets?.length ?? 0) >= 6;
    weatherSelect.disabled = disabled;
    gearSelect.disabled = disabled;
    moodSelect.disabled = disabled;
    packSelect.disabled = disabled;
    exportButton.disabled = busy || !state;
    dailyButton.disabled = disabled || !hasSportId(state?.dailyChallenge?.sportId);
    playButton.textContent = playing ? '正在执行…' : '随机玩一次';
    panel.setAttribute('aria-busy', String(busy));
    sportsList.querySelectorAll('button').forEach((item) => { item.disabled = disabled || item.dataset.unavailable === 'true'; });
    albumBody.querySelectorAll('.fx-replay').forEach((item) => { item.disabled = disabled || item.dataset.unavailable === 'true'; });
  }
  function dateLabel(value) {
    if (value == null || value === '') return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? field(value, '') : date.toLocaleString();
  }
  function postmark(entry) {
    const mark = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mark.setAttribute('class', 'fx-stamp'); mark.setAttribute('viewBox', '0 0 100 100'); mark.setAttribute('role', 'img');
    const place = storyOf(entry).location ?? entry?.location;
    const season = state?.seasonState?.active ? state.seasonState.name : '四季旅途';
    mark.setAttribute('aria-label', `邮戳：${field(place?.name, '青空')}, ${dateLabel(entry?.at) || '今日'}, ${season}`);
    const circle = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '50'); circle.setAttribute('cy', '50'); circle.setAttribute('r', '43'); circle.setAttribute('fill', 'none'); circle.setAttribute('stroke', 'currentColor'); circle.setAttribute('stroke-width', '2');
    mark.append(circle);
    [field(place?.name, '青空'), dateLabel(entry?.at).split(' ')[0] || '今日', season].forEach((value, index) => {
      const line = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
      line.setAttribute('x', '50'); line.setAttribute('y', String(38 + index * 14)); line.setAttribute('text-anchor', 'middle'); line.setAttribute('fill', 'currentColor'); line.setAttribute('font-size', index === 0 ? '11' : '8');
      line.textContent = value.length > 10 ? `${value.slice(0, 9)}…` : value; mark.append(line);
    });
    return mark;
  }
  async function reactToTrip(entry, reaction) {
    const tripId = entry?.tripId ?? storyOf(entry).tripId ?? entry?.id;
    if (!tripId || entry?.userReaction || !active()) return;
    try {
      const result = await post('reactTrip', { tripId, reaction });
      if (result?.trip) {
        currentReceipt = currentReceipt && recordKey(currentReceipt) === recordKey(entry) ? { ...currentReceipt, ...result.trip } : currentReceipt;
        if (state?.last && recordKey(state.last) === recordKey(entry)) state.last = { ...state.last, ...result.trip };
        historyItems = historyItems?.map(item => recordKey(item) === recordKey(entry) ? { ...item, ...result.trip } : item);
      }
      await refresh(true);
      notice.textContent = '回信已送达，小蓝鲸记住这份鼓励了。';
    } catch (error) { showError(`互动发送失败：${getError(error)}`); }
  }
  function addField(parent, label, value, className = 'fx-text') {
    const group = node('div', 'fx-field');
    group.append(node('div', 'fx-label', label), node('div', className, value));
    parent.append(group);
  }
  async function copyPrompt(value, trigger) {
    if (!value || !active()) return;
    try {
      if (typeof ctx.copyText === 'function') {
        await ctx.copyText(value);
      } else {
        const clipboard = view?.navigator?.clipboard;
        if (!clipboard?.writeText) throw new Error('当前环境不支持剪贴板，请选中提示词手动复制。');
        await clipboard.writeText(value);
      }
      if (active()) {
        notice.textContent = '提示词已复制。';
        trigger.textContent = '已复制';
      }
    } catch (error) {
      if (active()) notice.textContent = `复制失败：${getError(error)}`;
    }
  }
  function addPrompt(parent, value, historical) {
    const prompt = text(value);
    const group = node('details', 'fx-field fx-prompt-toggle');
    group.append(node('summary', '', '展开绘图提示词'));
    const head = node('div', 'fx-field-head');
    const copy = button('复制', () => copyPrompt(prompt, copy), 'fx-copy');
    copy.disabled = !prompt;
    copy.setAttribute('aria-label', '复制绘图提示词');
    head.append(node('div', 'fx-label', 'DRAW.PROMPT · 绘图提示词'), copy);
    const content = node('pre', 'fx-prompt', prompt || (historical ? '历史未保存提示词' : '本次未返回提示词'));
    content.tabIndex = 0;
    group.append(head, content);
    parent.append(group);
  }
  function closeViewer() {
    if (!viewerOpen) return;
    viewerOpen = false;
    viewerEntry = null;
    viewerVersion += 1;
    viewer.hidden = true;
    viewerImage.removeAttribute('src');
    [heading, errorBox, tabs, ...tabPanels, notice].forEach((element) => { element.inert = false; });
    if (viewerReturnFocus?.isConnected) viewerReturnFocus.focus();
    else refreshButton.focus();
    viewerReturnFocus = null;
  }
  function openViewer(url, label, trigger, entry) {
    if (!active()) return;
    viewerReturnFocus = trigger;
    viewerEntry = entry;
    viewerVersion += 1;
    viewerNotice.textContent = '';
    savePostcardButton.disabled = false;
    viewerImage.src = url;
    viewerImage.alt = label;
    viewerLabel.textContent = label;
    viewer.hidden = false;
    viewerOpen = true;
    [heading, errorBox, tabs, ...tabPanels, notice].forEach((element) => { element.inert = true; });
    closeViewerButton.focus();
  }
  listeners(viewer, 'click', (event) => { if (event.target === viewer) closeViewer(); });
  listeners(viewer, 'keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); closeViewer(); }
    if (event.key === 'Tab') {
      event.preventDefault();
      const controls = savePostcardButton.disabled ? [closeViewerButton] : [closeViewerButton, savePostcardButton];
      const index = controls.indexOf(doc.activeElement);
      controls[(index + (event.shiftKey ? controls.length - 1 : 1)) % controls.length].focus();
    }
  });

  async function savePostcard() {
    if (!active() || !viewerOpen || savePostcardButton.disabled) return;
    const version = viewerVersion;
    const entry = viewerEntry;
    const current = () => active() && viewerOpen && viewerVersion === version;
    savePostcardButton.disabled = true;
    viewerNotice.textContent = '正在合成明信片…';
    try {
      const canvas = doc.createElement('canvas');
      const context = canvas.getContext?.('2d');
      const download = doc.createElement('a');
      if (!context || typeof canvas.toDataURL !== 'function') throw new Error('当前环境不支持 Canvas 2D，暂时无法合成明信片。');
      if (!('download' in download) || typeof download.click !== 'function') throw new Error('当前宿主不支持文件下载，请在支持下载的浏览器中保存明信片。');
      if (typeof viewerImage.decode === 'function') await viewerImage.decode();
      if (!current()) return;
      const width = viewerImage.naturalWidth;
      const height = viewerImage.naturalHeight;
      if (!(width > 0 && height > 0)) throw new Error('照片尚未加载完成，请稍后再试。');
      const photoHeight = Math.round(Math.min(1000, Math.max(360, 1080 * height / width)));
      canvas.width = 1200;
      canvas.height = photoHeight + 500;
      context.fillStyle = '#eaf5ff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (let offset = -canvas.height; offset < canvas.width; offset += 28) {
        context.strokeStyle = Math.floor((offset + canvas.height) / 28) % 2 ? '#245c9c' : '#d95858';
        context.lineWidth = 10; context.beginPath(); context.moveTo(offset, 0); context.lineTo(offset + canvas.height, canvas.height); context.stroke();
      }
      context.fillStyle = '#ffffff';
      context.fillRect(30, 30, canvas.width - 60, canvas.height - 60);
      context.strokeStyle = '#418cce'; context.lineWidth = 2; context.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);
      context.fillStyle = '#1459d9';
      context.font = 'bold 26px sans-serif';
      context.fillText('青空极限运动 · 旅途明信片', 60, 85, 1080);
      const scale = Math.min(1080 / width, photoHeight / height);
      context.drawImage(viewerImage, 60 + (1080 - width * scale) / 2, 110 + (photoHeight - height * scale) / 2, width * scale, height * scale);
      const footer = photoHeight + 140;
      context.strokeRect(60, footer, 310, 58);
      context.font = 'bold 28px sans-serif';
      context.fillText(sportName(entry), 76, footer + 38, 278);
      context.font = '22px sans-serif';
      context.fillText(`${weatherLabel(entry)} · ${dateLabel(entry?.at) || '日期未记录'}`, 395, footer + 38, 740);
      const postcardLocation = storyOf(entry).location ?? entry?.location;
      if (postcardLocation) {
        context.fillStyle = '#1459d9';
        context.font = 'bold 22px sans-serif';
        context.fillText(`\u{1F4CD} ${postcardLocation.name} \u00b7 ${postcardLocation.region}`, 60, footer + 92, 1080);
        context.fillStyle = '#617386';
        context.font = '20px sans-serif';
        context.fillText(postcardLocation.scenery ?? '', 60, footer + 124, 1080);
      }
      context.save();
      context.translate(1030, 135); context.rotate(-8 * Math.PI / 180);
      context.strokeStyle = '#315d88'; context.fillStyle = '#315d88'; context.lineWidth = 4;
      context.beginPath(); context.arc(0, 0, 66, 0, Math.PI * 2); context.stroke();
      context.font = 'bold 14px monospace'; context.textAlign = 'center';
      context.fillText((postcardLocation?.name ?? '青空').slice(0, 10), 0, -12, 110);
      context.font = '12px monospace'; context.fillText((dateLabel(entry?.at).split(' ')[0] || '今日').slice(0, 12), 0, 12, 110);
      context.fillText((state?.seasonState?.name || '四季旅途').slice(0, 10), 0, 34, 110);
      context.restore();
      context.fillStyle = '#192b3d';
      context.font = '26px sans-serif';
      const handwrittenNote = field(entry?.companionNote ?? storyOf(entry).companionNote, field(entry?.packItem?.bonusLine ?? storyOf(entry).packItem?.bonusLine, '把今天的青空，收藏进明信片。'));
      const characters = Array.from(handwrittenNote.replace(/\s+/gu, ' '));
      let line = '';
      let row = 0;
      const noteTop = postcardLocation ? footer + 172 : footer + 105;
      for (let index = 0; index < characters.length; index += 1) {
        const next = line + characters[index];
        if (context.measureText(next).width > 1060) {
          context.fillText(row === 2 ? `${line}…` : line, 60, noteTop + row * 36, 1080);
          row += 1;
          line = '';
          if (row === 3) break;
        }
        line += characters[index];
      }
      if (line && row < 3) context.fillText(line, 60, noteTop + row * 36, 1080);
      const png = canvas.toDataURL('image/png');
      if (!png.startsWith('data:image/png')) throw new Error('当前环境无法导出 PNG，请尝试其他浏览器。');
      if (!current()) return;
      download.href = png;
      download.download = `青空明信片-${sportName(entry).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 60)}.png`;
      download.hidden = true;
      panel.append(download);
      try { download.click(); } finally { download.remove(); }
      viewerNotice.textContent = '明信片 PNG 已生成并请求下载；若未出现文件，请检查宿主下载设置。';
    } catch (error) {
      if (current()) viewerNotice.textContent = `明信片保存失败：${getError(error)}`;
    } finally {
      if (current()) savePostcardButton.disabled = false;
    }
  }

  function loadJourneyImage(url) {
    return new Promise((resolve, reject) => {
      const image = node('img');
      let timer;
      const finish = (error) => {
        image.onload = null;
        image.onerror = null;
        if (timer !== undefined) view.clearTimeout(timer);
        journeyLoads.delete(cancel);
        if (error) { image.removeAttribute('src'); reject(error); }
        else resolve(image);
      };
      const cancel = () => finish(new Error('面板已关闭，长图合成已取消。'));
      journeyLoads.add(cancel);
      image.onload = () => finish();
      image.onerror = () => finish(new Error('照片无法解码，请重试或更换照片。'));
      if (typeof view?.setTimeout === 'function') timer = view.setTimeout(() => finish(new Error('照片加载超时，请稍后重试。')), 15000);
      image.src = url;
    });
  }
  async function saveJourney() {
    const current = () => active() && panel.parentNode === root && panel.isConnected !== false;
    if (!current() || composingJourney) return;
    journeyEntries = recentHistory().filter(imageAvailable).slice(0, 4);
    if (!journeyEntries.length) {
      journeyNotice.textContent = '近期还没有带图记录，留下一张旅途照片后再来合成长图吧。';
      return;
    }
    composingJourney = true;
    journeyButton.disabled = true;
    journeyNotice.textContent = `正在合成最近 ${journeyEntries.length} 张照片…`;
    let canvas;
    let downloadURL;
    try {
      canvas = node('canvas');
      const context = canvas.getContext?.('2d');
      const download = node('a');
      if (!context || typeof canvas.toBlob !== 'function') throw new Error('当前环境不支持 Canvas 2D / PNG 导出，暂时无法合成长图。');
      if (!('download' in download) || typeof download.click !== 'function' || typeof view?.URL?.createObjectURL !== 'function' || typeof view?.URL?.revokeObjectURL !== 'function') throw new Error('当前宿主不支持文件下载，请在支持下载的浏览器中保存长图。');
      const photos = [];
      for (const entry of journeyEntries) {
        const url = await imageURL(entry);
        if (!current()) return;
        if (!url) throw new Error('照片尚未就绪，请稍后重试。');
        const image = await loadJourneyImage(url);
        if (!current()) return;
        const width = image.naturalWidth;
        const height = image.naturalHeight;
        if (!(width > 0 && height > 0)) throw new Error('照片尺寸无效，暂时无法合成长图。');
        const scale = Math.min(896 / width, 720 / height, 1);
        photos.push({ entry, image, width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) });
      }
      canvas.width = 960;
      canvas.height = 100 + photos.reduce((sum, photo) => sum + photo.height + 150, 0);
      context.fillStyle = '#eaf4ff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#1459d9';
      context.font = 'bold 30px sans-serif';
      context.fillText('青空旅途长图', 32, 58, 896);
      let offset = 100;
      for (const photo of photos) {
        const place = storyOf(photo.entry).location ?? photo.entry.location;
        context.fillStyle = '#fff';
        context.fillRect(16, offset - 12, 928, photo.height + 138);
        context.drawImage(photo.image, (960 - photo.width) / 2, offset, photo.width, photo.height);
        context.fillStyle = '#192b3d';
        context.font = 'bold 24px sans-serif';
        context.fillText(`${sportName(photo.entry)} · ${field(place?.name, '青空旅途')}`, 32, offset + photo.height + 35, 896);
        context.font = '20px sans-serif';
        context.fillText(field(photo.entry.caption, '把今天的青空收藏起来。').replace(/\s+/gu, ' ').slice(0, 100), 32, offset + photo.height + 70, 896);
        context.fillStyle = '#617386';
        context.font = '16px sans-serif';
        context.fillText(dateLabel(photo.entry.at), 32, offset + photo.height + 102, 896);
        offset += photo.height + 150;
      }
      const blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('PNG 生成失败，请稍后重试。')), 'image/png'));
      if (!current()) return;
      downloadURL = view.URL.createObjectURL(blob);
      objectURLs.add(downloadURL);
      download.href = downloadURL;
      download.download = `青空旅途长图-${new Date().toISOString().slice(0, 10)}.png`;
      download.hidden = true;
      panel.append(download);
      try { download.click(); } finally { download.remove(); }
      if (current()) journeyNotice.textContent = `已合成 ${photos.length} 张照片并请求下载；若未出现文件，请检查宿主下载设置。`;
    } catch (error) {
      if (current()) journeyNotice.textContent = `长图保存失败：${getError(error)}`;
    } finally {
      if (downloadURL) {
        const release = () => { if (objectURLs.delete(downloadURL)) view.URL.revokeObjectURL(downloadURL); };
        if (current() && typeof view?.setTimeout === 'function') view.setTimeout(release, 1000);
        else release();
      }
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      journeyEntries = [];
      composingJourney = false;
      if (current()) journeyButton.disabled = false;
    }
  }

  // API args are arrays. state.sports is the effective list, including server overrides.
  const sportsFrom = (data) => Array.isArray(data?.sports) ? data.sports : [];
  const historyFrom = (data) => historyItems ?? (Array.isArray(data?.history) ? data.history : []);
  function recentHistory() {
    const records = [...historyFrom(state)];
    if (state?.last && !records.some(entry => (entry.tripId && entry.tripId === state.last.tripId) || (recordKey(entry) && recordKey(entry) === recordKey(state.last)))) records.push(state.last);
    return records.reverse().sort((left, right) => (Date.parse(right.at) || 0) - (Date.parse(left.at) || 0)).slice(0, 50);
  }
  const sportName = (entry) => field(entry?.sport?.name ?? entry?.name ?? entry?.sportName, '未提供运动名');
  const sportTag = (entry) => text(entry?.sport?.tag ?? entry?.tag);
  const hasSportId = (id) => typeof id === 'number' ? Number.isFinite(id) : typeof id === 'string' && Boolean(id.trim());
  const imageAvailable = (entry) => entry?.image != null && entry.image !== '';
  const imageName = (entry) => typeof entry?.image === 'string' ? entry.image : '';
  const validImageName = (name) => Boolean(name) && name === name.trim() && name !== '.' && name !== '..' && !/[\\/\\\\:\u0000-\u001f\u007f]/.test(name);
  const textMode = (entry) => entry?.draw === null;
  const recordKey = (entry) => entry?.at ? JSON.stringify([entry.at, entry.sportId ?? entry.sport?.id]) : '';
  const storyOf = (entry) => entry?.storyContext ?? sessionStories.get(recordKey(entry)) ?? entry ?? {};
  const weatherLabel = (entry) => {
    const weather = storyOf(entry).weather;
    return text(weather?.name) || weatherOptions.find(([id]) => id === (weather?.id ?? weather))?.[1] || '天气未记录';
  };
  const outcomeLabel = (entry) => outcomes[storyOf(entry).outcome] || '检定未记录';
  const sportDomain = (sport) => {
    const tag = sportTag(sport);
    return domains.find(([id, name]) => tag === id || tag.includes(name))?.[0] || (tag.includes('陆地') ? 'park' : '');
  };
  const selectedSport = () => sportsFrom(state).find(sport => sport.id === selectedSportId) || null;
  const selectedLocation = () => {
    const sport = selectedSport();
    return sport?.locations?.find(location => location.id === locationSelect.value) || null;
  };
  function renderMap() {
    mapPoints.replaceChildren();
    const locations = sportsFrom(state).flatMap(sport => (Array.isArray(sport.locations) ? sport.locations : []).map(location => ({ ...location, sport })));
    const visibleLocations = locations.filter(location => Number.isFinite(location.mapX) && Number.isFinite(location.mapY));
    visibleLocations.forEach(location => {
      const point = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
      point.setAttribute('cx', String(location.mapX * 10));
      point.setAttribute('cy', String(location.mapY * 5));
      point.setAttribute('r', '7');
      point.setAttribute('class', `fx-map-point ${state?.visitedLocations?.[location.id] ? 'fx-visited' : 'fx-unvisited'}`);
      point.setAttribute('tabindex', '0');
      point.setAttribute('role', 'button');
      point.setAttribute('aria-label', `${location.name} · ${sportName(location.sport)} · ${location.region}`);
      const select = () => {
        selectedMapLocationId = location.id;
        mapDetail.replaceChildren(node('strong', '', `${location.name} · ${sportName(location.sport)}`), node('span', '', `${location.region} · ${field(location.scenery)} · 打卡 ${state?.visitedLocations?.[location.id]?.count ?? 0} 次`));
      };
      listeners(point, 'click', select);
      listeners(point, 'focus', select);
      listeners(point, 'keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); } });
      mapPoints.append(point);
    });
    if (!visibleLocations.some(location => location.id === selectedMapLocationId)) {
      mapDetail.textContent = visibleLocations.length ? `地图上有 ${visibleLocations.length} 处内置与自定义地标；亮点代表已打卡。` : '暂无带坐标的地标。';
    }
  }
  async function expeditionAction(action, payload = {}) {
    if (!active() || playing || refreshing || changingSports) return;
    try {
      await post(action, payload);
      await refresh(true);
      notice.textContent = action === 'startExpedition' ? '远征已开启。' : action === 'abandonExpedition' ? '远征已放弃。' : '远征已更新。';
    } catch (error) { showError(`远征操作失败：${getError(error)}`); }
  }
  function renderExpeditions() {
    expeditionSection.replaceChildren();
    const routes = Array.isArray(state?.expeditions) ? state.expeditions : [];
    if (!routes.length) return;
    expeditionSection.append(node('h3', '', '连环探险 · 远征路线'));
    routes.forEach(route => {
      const card = node('article', 'fx-expedition');
      const head = node('div', 'fx-expedition-head');
      head.append(node('strong', '', `${route.badge ?? '🧭'} ${route.name}`), badge(route.active ? `进行中 ${route.progress}/${route.stops?.length ?? 3}` : route.completed ? '已完成' : '待开启', route.active || route.completed ? 'fx-good' : ''));
      card.append(head, node('p', 'fx-small fx-muted', field(route.desc)));
      const stops = node('div', 'fx-expedition-stops');
      (route.stops ?? []).forEach(stop => {
        const done = (route.completedStopIds ?? []).includes(stop.locationId);
        stops.append(node('span', `fx-expedition-stop${done ? ' fx-done' : ''}`, `${done ? '✓ ' : ''}${field(stop.label ?? stop.location?.name)} · ${field(stop.sport?.name ?? stop.sportId)}`));
      });
      card.append(stops);
      if (route.active && route.nextStop) {
        const next = button(`沿远征下一站出发 · ${field(route.nextStop.label)}`, () => {
          const stop = route.nextStop;
          selectedSportId = stop.sportId;
          sportSelect.value = stop.sportId;
          syncLocationSelector();
          locationSelect.value = stop.locationId;
          play(stop.sportId, undefined, { locationId: stop.locationId, expeditionId: route.id });
        });
        card.append(next, button('放弃远征', () => expeditionAction('abandonExpedition')));
      } else if (!route.active && !route.completed) card.append(button('开启远征', () => expeditionAction('startExpedition', { expeditionId: route.id })));
      expeditionSection.append(card);
    });
  }
  function syncLocationSelector() {
    const sport = selectedSport();
    const previous = locationSelect.value;
    locationSelect.replaceChildren(option('', '随机目的地'));
    (Array.isArray(sport?.locations) ? sport.locations : []).forEach(location => {
      locationSelect.append(option(location.id, `${field(location.name)} (${field(location.region)})`));
    });
    locationSelect.value = (sport?.locations ?? []).some(location => location.id === previous) ? previous : '';
    locationPreview.replaceChildren();
    const location = selectedLocation();
    if (location) locationPreview.append(node('strong', '', `📍 ${location.name} · ${location.region}`), node('span', '', location.scenery));
    renderLocationManager();
  }
  function syncSportSelector() {
    const sports = sportsFrom(state);
    const previous = selectedSportId;
    sportSelect.replaceChildren(option('', '请选择运动'));
    sports.forEach(sport => sportSelect.append(option(sport.id, sportName(sport))));
    selectedSportId = sports.some(sport => sport.id === previous) ? previous : (sports[0]?.id ?? '');
    sportSelect.value = selectedSportId;
    syncLocationSelector();
  }
  function renderLocationManager() {
    locationList.replaceChildren();
    const sport = selectedSport();
    const locations = Array.isArray(sport?.locations) ? sport.locations : [];
    if (!sport) { locationList.append(node('span', 'fx-muted fx-small', '请先在运动清单点击一项运动，再管理它的地标。')); return; }
    if (!locations.length) locationList.append(node('span', 'fx-muted fx-small', '当前运动还没有地标，可添加第一处风景。'));
    locations.forEach(location => {
      const row = node('div', 'fx-location-row');
      const label = node('span', '', `${location.name} · ${location.region}`);
      const actions = node('span', 'fx-row');
      const edit = button('编辑', () => {
        editingLocationId = location.id;
        locationIdInput.value = location.id;
        locationNameInput.value = location.name;
        locationRegionInput.value = location.region;
        locationSceneryInput.value = location.scenery;
        locationTools.open = true;
        locationNameInput.focus();
      });
      const remove = button('删除/隐藏', () => removeLocationEntry(location.id), 'fx-delete');
      actions.append(edit, remove); row.append(label, actions); locationList.append(row);
    });
  }
  async function setSeason(value) {
    panel.setAttribute('data-season', value === 'auto' ? (state?.seasonState?.id || 'off') : value);
    try {
      seasonSelect.disabled = true;
      const result = await call('setSeason', [{ seasonOverride: value }]);
      if (result?.ok !== true) throw new Error('季节接口返回格式无效。');
      seasonOverride = result.seasonOverride ?? value;
      await refresh(true);
      notice.textContent = '季节活动设置已更新。';
    } catch (error) {
      seasonSelect.value = seasonOverride ?? (state?.seasonState?.id ?? 'off');
      showError(`季节设置失败：${getError(error)}`);
    } finally { seasonSelect.disabled = false; setBusy(); }
  }
  listeners(seasonSelect, 'change', () => setSeason(seasonSelect.value));
  async function saveLocation() {
    const sport = selectedSport();
    if (!sport) { showError('请先选择要管理地标的运动。'); return; }
    const name = locationNameInput.value.trim();
    const region = locationRegionInput.value.trim();
    const scenery = locationSceneryInput.value.trim();
    const id = (locationIdInput.value.trim() || `custom-location-${Date.now()}`).toLocaleLowerCase().replace(/[^a-z0-9-]+/gu, '-').replace(/^-+|-+$/gu, '').slice(0, 64) || `custom-location-${Date.now()}`;
    if (!name || !region || !scenery) { showError('地点名称、地区和风景描述均不能为空。'); return; }
    try {
      await call('upsertLocation', [{ sportId: sport.id, location: { id, name, region, scenery } }]);
      editingLocationId = '';
      locationForm.reset?.();
      await refresh(true);
      locationTools.open = true;
      notice.textContent = '地标已保存。';
    } catch (error) { showError(`地标保存失败：${getError(error)}`); }
  }
  async function removeLocationEntry(locationId) {
    const sport = selectedSport();
    if (!sport) return;
    try {
      await call('removeLocation', [{ sportId: sport.id, locationId }]);
      await refresh(true);
      notice.textContent = '地标已删除或隐藏。';
    } catch (error) { showError(`地标删除失败：${getError(error)}`); }
  }
  function openExportPack() {
    const sports = sportsFrom(state);
    const ids = new Set(sports.filter(sport => sport.isCustom).map(sport => sport.id));
    Object.entries(state?.customLocations ?? {}).forEach(([id, locations]) => {
      if (Array.isArray(locations) && locations.length) ids.add(id);
    });
    exportChoices.replaceChildren();
    ids.forEach(id => {
      const label = node('label', 'fx-row');
      const checkbox = node('input');
      checkbox.type = 'checkbox';
      checkbox.value = id;
      checkbox.checked = true;
      const sport = sports.find(item => item.id === id);
      label.append(checkbox, node('span', '', `${sport ? sportName(sport) : id} · ${id}`));
      exportChoices.append(label);
    });
    exportStatus.textContent = ids.size ? '默认全选，可取消不需要的运动。' : '暂无可导出的自定义运动或地标。';
    exportSubmit.disabled = !ids.size;
    exportModal.hidden = false;
    (exportChoices.querySelector('input') ?? exportDialog.querySelectorAll('button').at(-1)).focus();
    releaseDetachedListeners();
  }
  async function exportPack() {
    if (!active() || exportSubmit.disabled) return;
    const sportIds = [...exportChoices.querySelectorAll('input')].filter(input => input.checked).map(input => input.value);
    if (!sportIds.length) { exportStatus.textContent = '请至少选择一项运动。'; return; }
    exportSubmit.disabled = true;
    exportStatus.textContent = '正在导出…';
    try {
      const result = await call('exportSports', [{ sportIds }]);
      if (!active()) return;
      const payload = JSON.stringify(result.pack ?? result, null, 2);
      const BlobType = view?.Blob;
      const URLType = view?.URL;
      if (!BlobType || !URLType?.createObjectURL) throw new Error('当前宿主不支持文件下载。');
      const url = URLType.createObjectURL(new BlobType([payload], { type: 'application/json' }));
      const anchor = doc.createElement('a');
      anchor.href = url;
      anchor.download = `fishx-sport-pack-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}.json`;
      anchor.hidden = true; panel.append(anchor); anchor.click(); anchor.remove();
      URLType.revokeObjectURL?.(url);
      notice.textContent = '运动包已导出。';
      closeExport();
    } catch (error) {
      if (active()) { exportStatus.textContent = `导出失败：${getError(error)}`; showError(exportStatus.textContent); }
    } finally { if (active()) exportSubmit.disabled = false; }
  }
  async function importPack() {
    let raw = importText.value.trim();
    try {
      const file = importInput.files?.[0];
      if (!raw && file?.text) raw = (await file.text()).trim();
      if (!raw) throw new Error('请先选择文件或粘贴 JSON。');
      const pack = JSON.parse(raw);
      const conflictMode = overwriteRadio.checked ? 'overwrite' : 'skip';
      const result = await call('importSports', [{ pack, conflictMode }]);
      const summary = ['importedSports', 'overwrittenSports', 'skippedSports', 'importedLocations', 'overwrittenLocations', 'skippedLocations']
        .filter(key => Number.isFinite(result?.[key])).map(key => `${key.replace(/([A-Z])/g, ' $1')} ${result[key]}`).join(' · ');
      importDialog.hidden = true;
      importText.value = '';
      await refresh(true);
      notice.textContent = `导入完成：${summary || '已处理'}`;
    } catch (error) { showError(`导入失败：${getError(error)}`); }
  }

  function syncReceipt() {
    if (!currentReceipt || receiptDryRun) return;
    const candidates = [state?.last, ...historyFrom(state)].filter(Boolean);
    let matching;
    if (receiptRecord) matching = candidates.find(entry => recordKey(entry) === receiptRecord);
    else {
      const latest = state?.last;
      const story = currentReceipt.storyContext;
      if (latest && recordKey(latest) && recordKey(latest) !== previousRecord
        && latest.sportId === currentReceipt.sport.id && latest.caption === currentReceipt.caption
        && (!currentReceipt.draw?.prompt || latest.prompt === currentReceipt.draw.prompt)
        && story?.totalPlays === state?.profile?.totalPlays
        && Number.isSafeInteger(story?.totalPlays)
        && story?.sportCount === state?.album?.[latest.sportId]?.count) {
        matching = latest;
        receiptRecord = recordKey(latest);
        sessionStories.set(receiptRecord, story);
        if (sessionStories.size > 50) sessionStories.delete(sessionStories.keys().next().value);
      }
    }
    if (matching) {
      currentReceipt = { ...currentReceipt, at: matching.at, ...(imageAvailable(matching) ? { image: matching.image } : {}) };
    }
    if (imageAvailable(currentReceipt)) {
      stopPolling();
      actionStatus.textContent = '本次照片已挂接，手账已更新。';
    }
  }

  function stopPolling() {
    if (!polling) return;
    view.clearTimeout(polling.timer);
    view.clearTimeout(polling.deadline);
    polling = null;
  }
  function startPolling() {
    stopPolling();
    if (!active() || receiptDryRun || !text(state?.config?.drawTool).trim() || textMode(currentReceipt) || imageAvailable(currentReceipt)) return;
    const cycle = { attempts: 0, timer: null, deadline: null };
    polling = cycle;
    const expire = () => {
      if (polling !== cycle) return;
      stopPolling();
      if (active()) actionStatus.textContent = '本次自动等待已结束；稍后可点击刷新查看照片。';
    };
    const schedule = () => { cycle.timer = view.setTimeout(tick, 2500); };
    async function tick() {
      if (!active() || polling !== cycle) return;
      if (refreshing || playing || changingSports) { schedule(); return; }
      const sequence = stateSequence;
      cycle.attempts += 1;
      try {
        const next = await call('state');
        if (!active() || polling !== cycle) return;
        if (sequence === stateSequence) {
          validateState(next);
          const changed = JSON.stringify(next) !== JSON.stringify(state);
          state = next;
          syncReceipt();
          if (changed) {
            historyItems = historyItems?.map(entry => ({ ...entry, ...next.history.find(item => recordKey(item) === recordKey(entry)) }));
            render();
          }
        }
      } catch (error) {
        if (active() && polling === cycle) actionStatus.textContent = `自动刷新暂时失败，将重试：${getError(error)}`;
      }
      if (!active() || polling !== cycle) return;
      if (cycle.attempts >= 24) expire();
      else schedule();
    }
    actionStatus.textContent = '正在等待照片，每 2.5 秒自动检查，最多约 1 分钟。';
    schedule();
    cycle.deadline = view.setTimeout(expire, 60000);
  }

  function collectionItems(kind, fallback) {
    const items = state?.collectionCatalog?.[kind];
    if (!Array.isArray(items)) return fallback;
    return [...items, ...fallback.filter(item => !items.some(known => known.id === item.id))];
  }
  function addSilhouette(card, item) {
    if (item.unlocked !== false) return;
    card.classList.add('fx-locked');
    const silhouette = node('span', 'fx-silhouette');
    silhouette.setAttribute('aria-hidden', 'true');
    const clue = field(item.clue, '出发体验，发现这份青空收藏。');
    card.setAttribute('title', `未解锁：${clue}`);
    card.append(silhouette, node('p', 'fx-clue', `解锁线索：${clue}`));
  }
  function renderCollectionRings(groups) {
    collectionOverview.replaceChildren(node('h2', '', '青空图鉴 · 收集进度'));
    const rings = node('div', 'fx-rings');
    groups.forEach(([label, items]) => {
      const count = items.filter(item => item.unlocked === true).length;
      const description = `${label} ${count} / ${items.length}`;
      const ring = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ring.setAttribute('class', 'fx-ring');
      ring.setAttribute('viewBox', '0 0 80 80');
      ring.setAttribute('role', 'img');
      ring.setAttribute('aria-label', description);
      ['fx-ring-track', 'fx-ring-value'].forEach(className => {
        const circle = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', className);
        circle.setAttribute('cx', '40');
        circle.setAttribute('cy', '40');
        circle.setAttribute('r', '32');
        circle.setAttribute('fill', 'none');
        circle.setAttribute('stroke-width', '6');
        if (className === 'fx-ring-value') {
          circle.setAttribute('pathLength', '100');
          circle.setAttribute('stroke-dasharray', '100');
          circle.setAttribute('stroke-dashoffset', String(100 - (items.length ? count / items.length * 100 : 0)));
        }
        ring.append(circle);
      });
      const item = node('div', 'fx-ring-item');
      item.append(ring, node('span', '', description));
      rings.append(item);
    });
    collectionOverview.append(rings);
  }
  function renderPresets() {
    presetList.replaceChildren();
    (state?.presets ?? []).forEach(preset => {
      const capsule = node('span', 'fx-row');
      const apply = button(preset.name, () => {
        weatherSelect.value = weatherOptions.some(([id]) => id === preset.weather) ? preset.weather : '';
        const locked = preset.gear && !state.unlockedGear?.includes(preset.gear);
        if (!locked) gearSelect.value = preset.gear || '';
        selectedPackItemId = state.packItems?.some(item => item.id === preset.packItemId) ? preset.packItemId : '';
        packSelect.value = selectedPackItemId;
        presetStatus.textContent = `已应用「${preset.name}」${locked ? '；该装备尚未解锁，已保留当前装备。' : '。'}`;
      });
      const remove = button('×', () => changePreset('deletePreset', preset.id), 'fx-delete');
      remove.setAttribute('aria-label', `删除预设：${preset.name}`);
      capsule.append(apply, remove);
      presetList.append(capsule);
    });
    if (!state?.presets?.length) presetList.append(node('span', 'fx-small fx-muted', '把常用的天气、装备与随身小物存成一组。'));
  }
  async function changePreset(action, id) {
    if (!active() || changingSports || playing || refreshing || !state) return;
    const name = presetName.value.trim();
    if (action === 'savePreset') {
      if ((state.presets?.length ?? 0) >= 6) { presetStatus.textContent = '最多保存 6 组行囊预设，请先删除一组。'; return; }
      if (!name || [...name].length > 24 || /[\u0000-\u001f\u007f-\u009f]/u.test(name)) {
        presetStatus.textContent = '预设名称须为 1–24 字，且不能包含控制字符。';
        presetName.focus();
        return;
      }
    }
    changingSports = true;
    stateSequence += 1;
    setBusy();
    presetStatus.textContent = '正在保存预设…';
    try {
      const payload = action === 'deletePreset' ? { id } : { name, weather: weatherSelect.value, gear: gearSelect.value, packItemId: packSelect.value };
      const result = await call(action, [payload]);
      if (!active()) return;
      if (result?.ok !== true || !Array.isArray(result.presets)) throw new Error('预设接口未返回有效列表。');
      state = { ...state, presets: result.presets };
      if (action === 'savePreset') presetName.value = '';
      renderPresets();
      releaseDetachedListeners();
      presetStatus.textContent = `${action === 'savePreset' ? '预设已保存' : '预设已删除'}（${result.presets.length}/6）。`;
    } catch (error) {
      if (active()) presetStatus.textContent = `预设保存失败：${getError(error)}`;
    } finally {
      if (active()) { changingSports = false; setBusy(); }
    }
  }
  function renderDepartureOptions() {
    const selectedMood = moodSelect.value;
    const moods = Array.isArray(state?.moodOptions) ? state.moodOptions : [];
    moodSelect.replaceChildren(option('', '不指定心情'), ...moods.map(item => option(item.id, item.label ?? item.name ?? item.id)));
    moodSelect.value = moods.some(item => item.id === selectedMood) ? selectedMood : '';
    const items = Array.isArray(state?.packItems) ? state.packItems : [];
    if (!items.some(item => item.id === selectedPackItemId)) selectedPackItemId = '';
    packSelect.replaceChildren(option('', '不携带随身小物'), ...items.map(item => option(item.id, item.name)));
    packSelect.value = selectedPackItemId;
    renderPresets();
  }
  function renderCollections(generation) {
    const sports = sportsFrom(state);
    const stampCount = sports.filter(sport => state?.album?.[sport.id]?.count > 0).length;
    const souvenirs = Object.values(state?.souvenirs ?? {}).filter(item => item && item.count > 0);
    const catalogSports = collectionItems('sports', sports.map(sport => ({ ...sport, unlocked: state?.album?.[sport.id]?.count > 0 })));
    const catalogLocations = collectionItems('locations', sports.flatMap(sport => (sport.locations ?? []).map(location => ({ ...location, sportName: sportName(sport), unlocked: Boolean(state?.visitedLocations?.[location.id]) }))));
    const catalogSouvenirs = collectionItems('souvenirs', souvenirs.map(item => ({ ...item, unlocked: true })));
    renderCollectionRings([['运动', catalogSports], ['地标', catalogLocations], ['纪念品', catalogSouvenirs]]);
    capsules.replaceChildren(badge(field(state?.personality?.name, '元气探索者'), 'fx-good'), badge(`总次数 ${state?.profile?.totalPlays ?? 0}`), badge(`印章 ${stampCount}/${sports.length}`), badge(`纪念品 ${souvenirs.length}`), badge(`连击 ${state?.streak?.current ?? 0} 天`));
    personalityCard.replaceChildren(node('h2', '', '运动性格'), node('h3', '', field(state?.personality?.name, '元气探索者')), node('p', 'fx-muted', field(state?.personality?.desc, '出发体验，发现自己的运动性格。')));
    const season = state?.seasonState;
    seasonTitle.textContent = season?.active ? `${season.name} \u00b7 \u5b63\u8282\u9650\u5b9a\u6d3b\u52a8` : '\u5b63\u8282\u6d3b\u52a8\u5df2\u5173\u95ed';
    seasonHint.textContent = [season?.active && season?.festival?.name ? `\u8282\u65e5\u5f69\u86cb\uff1a${season.festival.name}` : '', season?.weather ? `\u5f53\u5b63\u63a8\u8350\uff1a${season.weather}` : ''].filter(Boolean).join(' \u00b7 ') || '\u9009\u62e9\u5b63\u8282\uff0c\u53d1\u73b0\u5f53\u5b63\u63a8\u8350\u4e0e\u8282\u65e5\u98ce\u666f';
    seasonSelect.value = seasonOverride ?? (season?.id ?? 'off');
    panel.setAttribute('data-season', season?.id || 'off');
    const challenge = state?.dailyChallenge;
    dailyButton.hidden = !hasSportId(challenge?.sportId);
    dailyButton.replaceChildren(node('strong', '', '今日青空挑战'), node('span', '', `${field(challenge?.sportName)} · ${field(challenge?.weatherName, '任意天气')}`), badge(challenge?.completed ? '已完成' : '未完成', challenge?.completed ? 'fx-good' : ''), node('div', 'fx-small', challenge?.completed ? '今日奖励已领取 · 仍可再次体验' : '首次完成：双倍 XP + 必掉纪念品 · 点击出发'));
    achievementBody.replaceChildren();
    const catalog = Array.isArray(state?.achievementCatalog) ? state.achievementCatalog : [];
    catalog.forEach(item => {
      const unlocked = state?.achievements?.[item.id];
      const card = node('article', `fx-postcard${unlocked ? ' fx-collected' : ''}`);
      card.append(badge(unlocked ? '✦ 已解锁' : '○ 未解锁', unlocked ? 'fx-good' : ''), node('h3', '', field(item.name)), node('p', 'fx-small', field(item.desc)));
      if (unlocked?.unlockedAt) card.append(node('p', 'fx-small fx-muted', dateLabel(unlocked.unlockedAt)));
      achievementBody.append(card);
    });
    if (!catalog.length) achievementBody.append(node('p', 'fx-muted', '暂无成就目录'));
    const selectedGear = gearSelect.value;
    const unlocked = Array.isArray(state?.unlockedGear) ? state.unlockedGear : [];
    gearSelect.replaceChildren(option('', '随机'));
    gearOptions.forEach(([id, name, condition]) => {
      const available = unlocked.includes(id);
      gearSelect.append(option(id, available ? name : `${name} · ${condition}解锁`, !available));
    });
    unlocked.filter(id => typeof id === 'string' && !gearOptions.some(([known]) => known === id)).forEach(id => gearSelect.append(option(id, id)));
    gearSelect.value = unlocked.includes(selectedGear) ? selectedGear : '';
    growthCard.replaceChildren(node('h2', '', '成长概览'), node('p', 'fx-muted', `总游玩次数 ${state?.profile?.totalPlays ?? 0}`));
    const progressList = node('div', 'fx-progress');
    domains.forEach(([id, name]) => {
      const domain = state?.profile?.domains?.[id];
      const level = Math.max(1, Math.min(10, Number(domain?.level) || 1));
      const xp = Math.max(0, Number(domain?.xp) || 0);
      const progress = level >= 10 ? 50 : Math.max(0, Math.min(50, xp - (level - 1) * 50));
      const label = `${name} · Lv.${level} · ${level >= 10 ? `已满级 · 累计 ${xp} XP` : `${progress} / 50 XP`}`;
      const row = node('div', 'fx-small', label);
      const bar = node('progress');
      bar.max = 50;
      bar.value = progress;
      bar.setAttribute('aria-label', label);
      row.append(bar);
      progressList.append(row);
    });
    growthCard.append(progressList);
    const visited = Object.keys(state?.visitedLocations ?? {}).length;
    const locationTotal = sports.reduce((sum, sport) => sum + (sport.locations?.length ?? 0), 0);
    growthCard.append(node('p', 'fx-small fx-location-progress', `\u4e16\u754c\u5730\u6807\u6253\u5361\uff1a${visited} / ${locationTotal}`));
    albumCount.textContent = `已解锁 ${catalogSports.filter(item => item.unlocked === true).length} / ${catalogSports.length}`;
    albumFilters.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.filter === albumFilter)));
    albumBody.replaceChildren();
    catalogSports.forEach(sport => {
      const collected = state?.album?.[sport.id];
      const lit = sport.unlocked === true;
      if (albumFilter === 'unlocked' && !lit || albumFilter === 'locked' && lit) return;
      const card = node('article', `fx-postcard${lit ? ' fx-collected' : ''}`);
      addSilhouette(card, sport);
      card.append(badge(lit ? '✦ 印章已点亮' : '○ 等待初体验', lit ? 'fx-good' : ''), node('h3', '', sportName(sport)), node('p', 'fx-small fx-muted', `游玩 ${collected?.count ?? 0} 次 · 最佳：${outcomes[collected?.bestOutcome] || '暂无评级'}`));
      const representative = [state?.last, ...historyFrom(state)].find(entry => entry && entry.image === collected?.lastImage && entry.sportId === sport.id);
      if (lit) addImage(card, { ...representative, sport, image: collected?.lastImage }, generation);
      const replay = button(lit ? '再玩一次' : '点亮印章', () => play(sport.id), 'fx-replay');
      replay.dataset.unavailable = String(!hasSportId(sport.id) || !sports.some(item => item.id === sport.id));
      card.append(replay);
      albumBody.append(card);
    });
    if (!albumBody.children.length) albumBody.append(node('p', 'fx-muted', '此筛选下暂无运动印章'));
    locationCatalogBody.replaceChildren();
    catalogLocations.forEach(item => {
      const card = node('article', `fx-postcard${item.unlocked === true ? ' fx-collected' : ''}`);
      addSilhouette(card, item);
      card.append(badge(item.unlocked === true ? '✦ 已打卡' : '○ 未解锁'), node('h3', '', field(item.name)), node('p', 'fx-small fx-muted', `${field(item.region)} · ${field(item.sportName)}`));
      locationCatalogBody.append(card);
    });
    if (!catalogLocations.length) locationCatalogBody.append(node('p', 'fx-muted', '暂无地标目录'));
    souvenirBody.replaceChildren();
    if (!catalogSouvenirs.length) souvenirBody.append(node('p', 'fx-muted', '还没有纪念品，初次体验一项运动，收下第一份旅途纪念吧。'));
    catalogSouvenirs.forEach(item => {
      const card = node('article', `fx-postcard${item.unlocked === true ? ' fx-collected' : ''}`);
      addSilhouette(card, item);
      if (item.seasonal) card.append(badge('\u9650\u5b9a', 'fx-good'));
      const sport = sports.find(entry => entry.id === item.sportId);
      card.append(badge(item.unlocked === true ? `获得 ${state?.souvenirs?.[item.id]?.count ?? item.count ?? 1} 次` : '○ 未解锁', item.unlocked === true ? 'fx-good' : ''), node('h3', '', field(item.name)), node('p', 'fx-small fx-muted', sport ? sportName(sport) : field(item.sportName ?? item.sportId)), node('p', 'fx-small', field(item.desc, '暂无描述')));
      souvenirBody.append(card);
    });
  }

  async function imageURL(entry) {
    const name = imageName(entry);
    if (!imageAvailable(entry)) return null;
    if (!validImageName(name)) throw new Error('图片记录不是有效文件名；面板不会读取路径或外部地址。');
    if (imageCache.has(name)) return imageCache.get(name);
    const pending = (async () => {
      const binary = await call('image', [{ name }], true);
      if (!active()) return null;
      const BlobType = view?.Blob;
      const URLType = view?.URL;
      if (!BlobType || !URLType?.createObjectURL) throw new Error('当前环境无法预览图片。');
      const isBytes = (value) => value instanceof ArrayBuffer || ArrayBuffer.isView(value);
      const mime = text(binary?.contentType ?? binary?.mime);
      let blob;
      if (binary instanceof BlobType) blob = binary;
      else if (binary?.blob instanceof BlobType) blob = binary.blob;
      else if (binary?.data instanceof BlobType) blob = binary.data;
      else if (isBytes(binary?.data)) blob = new BlobType([binary.data], { type: mime });
      else if (isBytes(binary?.bytes)) blob = new BlobType([binary.bytes], { type: mime });
      else if (isBytes(binary)) blob = new BlobType([binary]);
      else if (typeof binary?.arrayBuffer === 'function') blob = new BlobType([await binary.arrayBuffer()], { type: text(binary.headers?.get?.('content-type')) });
      else throw new Error('invokeBinary 未返回可预览的图片二进制；面板不会读取 $file.path。');
      if (!active()) return null;
      if (!blob.size) throw new Error('image 接口返回空图片。');
      if (blob.type && blob.type !== 'application/octet-stream' && !blob.type.startsWith('image/')) throw new Error('image 接口返回的内容不是图片。');
      const url = URLType.createObjectURL(blob);
      objectURLs.add(url);
      return url;
    })();
    imageCache.set(name, pending);
    try { return await pending; }
    catch (error) { if (imageCache.get(name) === pending) imageCache.delete(name); throw error; }
  }
  function pruneImages() {
    const referenced = new Set([viewerEntry, currentReceipt, state?.last, ...historyFrom(state), ...journeyEntries].filter(Boolean).map(imageName));
    Object.values(state?.album ?? {}).forEach(entry => { if (entry?.lastImage) referenced.add(entry.lastImage); });
    for (const [id, pending] of imageCache) {
      if (referenced.has(id)) continue;
      imageCache.delete(id);
      pending.then((url) => {
        if (url && imageCache.get(id) !== pending && objectURLs.delete(url)) view?.URL?.revokeObjectURL(url);
      }).catch(() => {});
    }
  }
  function addImage(parent, entry, generation) {
    if (!imageAvailable(entry)) return;
    const box = node('div', 'fx-image-box');
    const placeholder = node('div', 'fx-image-empty');
    const message = node('div', '', '正在读取图片…');
    placeholder.append(message);
    box.append(placeholder);
    parent.append(box);
    async function load() {
      message.textContent = '正在读取图片…';
      placeholder.replaceChildren(message);
      releaseDetachedListeners();
      try {
        const url = await imageURL(entry);
        if (!active() || generation !== renderSequence || !withinPanel(box)) return;
        if (!url) { message.textContent = '暂无可预览图片'; return; }
        const label = `${sportName(entry)}${sportTag(entry) ? ` · ${sportTag(entry)}` : ''}`;
        const preview = button('', () => openViewer(url, label, preview, entry), 'fx-preview');
        preview.setAttribute('aria-label', `放大查看：${label}`);
        const image = node('img');
        image.alt = `${label}的运动图片`;
        image.loading = 'lazy';
        listeners(image, 'error', () => {
          if (!active() || !withinPanel(box)) return;
          message.textContent = '图片无法解码或已不可用';
          placeholder.replaceChildren(message);
          box.replaceChildren(placeholder);
          releaseDetachedListeners();
        });
        image.src = url;
        preview.append(image, node('span', '', '点击放大预览'));
        box.replaceChildren(preview);
        releaseDetachedListeners();
      } catch (error) {
        if (!active() || generation !== renderSequence || !withinPanel(box)) return;
        message.textContent = `图片读取失败：${getError(error)}`;
        placeholder.append(button('重试图片', load));
      }
    }
    load();
  }
  function rawValue(value) {
    if (value === undefined) return '未提供';
    if (value === null) return 'null';
    if (typeof value !== 'object') return String(value);
    try { return JSON.stringify(value); } catch { return '无法显示'; }
  }
  function statusText(value) {
    if (value == null) return '未提供状态';
    if (typeof value === 'boolean') return value ? '成功' : '未成功';
    if (typeof value !== 'object') return field(value);
    const parts = [text(value.name), text(value.status)];
    if (typeof value.ok === 'boolean') parts.push(value.ok ? '成功' : '未成功');
    if (typeof value.available === 'boolean') parts.push(value.available ? '可用' : '不可用');
    if (value.error) parts.push(getError(value.error));
    if (value.reason) parts.push(text(value.reason));
    return parts.filter(Boolean).join(' · ') || '未提供状态';
  }
  function renderReceipt(parent, entry, historical, generation) {
    parent.append(postmark(entry));
    const title = node('div', 'fx-row');
    title.append(node('h3', '', sportName(entry)));
    if (sportTag(entry)) title.append(node('span', 'fx-tag', sportTag(entry)));
    parent.append(title);
    const when = dateLabel(entry?.at);
    if (when) parent.append(node('div', 'fx-muted fx-small', when));
    const story = storyOf(entry);
    const storyBadges = node('div', 'fx-story');
    storyBadges.append(badge(weatherLabel(entry)), badge(outcomeLabel(entry), story.outcome === 'great' ? 'fx-good' : ''));
    if (story.gear?.name) storyBadges.append(badge(story.gear.name));
    if (story.dailyCompleted) storyBadges.append(badge('今日挑战完成 · 双倍 XP', 'fx-good'));
    if (Array.isArray(story.newAchievements)) story.newAchievements.forEach(item => storyBadges.append(badge(`新成就 · ${field(item.name)}`, 'fx-good fx-new-achievement')));
    parent.append(storyBadges);
    if (!historical && outcomeXP[story.outcome]) {
      const domainName = domains.find(([id]) => id === story.domain)?.[1] || '运动';
      parent.append(node('p', 'fx-note', `${domainName}熟练度 +${outcomeXP[story.outcome] * (story.dailyCompleted ? 2 : 1)} XP · Lv.${story.domainLevel ?? 1}${story.leveledUp ? ' · 升级啦！' : ''}${receiptDryRun ? '（试运行，不保存）' : ''}`));
    }
    if (story.location) parent.append(node('p', 'fx-note fx-location-receipt', `\u{1F4CD} ${field(story.location.name)} \u00b7 ${field(story.location.region)} \u00b7 ${field(story.location.scenery)}`));
    if (entry?.companionNote || story.companionNote) parent.append(node('p', 'fx-note fx-companion-note', `小蓝鲸来信：${field(entry?.companionNote ?? story.companionNote)}`));
    if (entry?.packItem?.bonusLine || story.packItem?.bonusLine) parent.append(node('p', 'fx-note fx-pack-bonus', field(entry?.packItem?.bonusLine ?? story.packItem?.bonusLine)));
    if (entry?.userReaction) parent.append(badge(`已${{ praise: '夸夸', encourage: '鼓励', highfive: '击掌' }[entry.userReaction] ?? '互动'}`, 'fx-good'));
    if (story.souvenir) parent.append(node('p', 'fx-note', `获得纪念品：${field(story.souvenir.name)}${story.souvenir.desc ? ` · ${story.souvenir.desc}` : ''}`));
    addField(parent, 'CAPTION · 运动文案', field(entry?.caption, historical ? '历史未保存文案' : '本次未返回文案'), 'fx-text fx-caption');
    if (!historical && entry?.drawError) parent.append(node('p', 'fx-note', `出图暂未成功：${getError(entry.drawError)}。文字手账已正常保存。`));
    addImage(parent, entry, generation);
    addPrompt(parent, historical ? entry?.prompt : entry?.draw?.prompt, historical);
    if (historical) {
      return;
    }
    if (entry?.tripId || story.tripId || entry?.id) {
      const reactions = node('div', 'fx-reactions');
      [['praise', '夸夸她'], ['encourage', '鼓励她'], ['highfive', '击掌']].forEach(([reaction, label]) => {
        const action = button(label, () => reactToTrip(entry, reaction));
        action.disabled = Boolean(entry?.userReaction);
        reactions.append(action);
      });
      parent.append(reactions);
    }
    const technical = node('details', 'fx-field fx-technical');
    technical.append(node('summary', '', '查看绘图状态'));
    const meta = node('div', 'fx-meta');
    const tools = node('div', 'fx-meta-cell');
    tools.append(node('div', 'fx-label', '绘图工具'));
    tools.append(node('div', 'fx-text fx-small', textMode(entry) ? '未调用（纯文字模式）' : statusText(entry?.draw?.tool)));
    const send = node('div', 'fx-meta-cell');
    send.append(node('div', 'fx-label', 'SEND · 回执原值'), node('div', 'fx-text fx-small', textMode(entry) ? '不适用（draw 为 null）' : rawValue(entry?.draw?.send)));
    meta.append(tools, send);
    technical.append(meta);
    parent.append(technical);
  }
  function renderSports() {
    sportsList.replaceChildren();
    const sports = sportsFrom(state);
    const challengeId = state?.dailyChallenge?.sportId;
    const searched = sports.filter(sport => !quickSearch || [sportName(sport), sportTag(sport), ...(sport.locations ?? []).flatMap(location => [location.name, location.region, location.scenery])].some(value => text(value).toLocaleLowerCase().includes(quickSearch)));
    const quickMatched = searched.filter(sport => {
      if (quickFilter === 'unvisited') return (sport.locations ?? []).some(location => !state?.visitedLocations?.[location.id]);
      if (quickFilter === 'daily') return sport.id === challengeId;
      if (quickFilter === 'skilled') return Number(state?.profile?.domains?.[sportDomain(sport)]?.level) >= 3;
      return true;
    });
    const filtered = category ? quickMatched.filter(sport => sportDomain(sport) === category) : quickMatched;
    sportsSource.textContent = `${filtered.length} 项运动`;
    sportFilters.querySelectorAll('button').forEach(item => {
      if (item.dataset.category !== undefined) item.setAttribute('aria-pressed', String(item.dataset.category === category));
    });
    quickFilters.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.quickFilter === quickFilter)));
    configStatus.textContent = text(state?.config?.drawTool).trim() ? '出图模式 · 照片就绪后自动收入手账' : '纯文字模式 · 同样积累熟练度与收藏';
    if (!sports.length) {
      sportsList.append(empty('state 未返回可用运动清单，请刷新或检查服务端配置。'));
      return;
    }
    if (!filtered.length) sportsList.append(node('p', 'fx-muted', '当前搜索或筛选条件下暂无运动'));
    filtered.forEach((sport) => {
      const row = node('article', 'fx-sport');
      const info = node('div', 'fx-sport-info');
      const title = node('div', 'fx-sport-title');
      title.append(node('h3', '', sportName(sport)));
      if (sport.isCustom) title.append(badge('自建', 'fx-good'));
      const tag = sportTag(sport);
      if (tag) title.append(node('span', 'fx-tag', tag));
      info.append(title);
      const selectable = hasSportId(sport.id);
      const count = state?.album?.[sport.id]?.count;
      if (count > 0) info.append(node('span', 'fx-count', `${count} 次`));
      const run = button('玩一次', () => { if (selectable) play(sport.id); });
      run.dataset.unavailable = String(!selectable);
      run.disabled = !selectable || playing || refreshing;
      run.setAttribute('aria-label', `玩这项：${sportName(sport)}`);
      row.append(info, run);
      if (sport.isCustom) {
        const remove = button('删除', () => changeSport('removeSport', { id: sport.id }), 'fx-delete');
        remove.setAttribute('aria-label', `删除自建运动：${sportName(sport)}`);
        row.append(remove);
      }
      sportsList.append(row);
    });
  }
  function renderHeatmap() {
    heatmap.replaceChildren();
    const calendar = node('div');
    calendar.append(node('h3', '', '青空出行热力图 · 近 12 周'));
    const cells = node('div', 'fx-heat-grid');
    cells.setAttribute('role', 'group');
    cells.setAttribute('aria-label', '最近 84 天出行次数，按列从上到下、从左到右排列');
    const hint = node('p', 'fx-small fx-muted', '浅 → 深：0 / 1 / 2 / 3+ 次；悬停或聚焦查看日期。');
    hint.setAttribute('aria-live', 'polite');
    const today = new Date();
    for (let offset = 83; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12);
      const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const rawCount = state?.dailyCounts?.[day];
      const count = Number.isSafeInteger(rawCount) && rawCount > 0 ? rawCount : 0;
      const label = `${day} · 出行 ${count} 次`;
      const cell = node('span', 'fx-heat-cell');
      cell.tabIndex = 0;
      cell.dataset.date = day;
      cell.setAttribute('data-level', String(Math.min(count, 3)));
      cell.setAttribute('title', label);
      cell.setAttribute('aria-label', label);
      listeners(cell, 'mouseenter', () => { hint.textContent = label; });
      listeners(cell, 'focus', () => { hint.textContent = label; });
      cells.append(cell);
    }
    calendar.append(cells);
    const copy = node('div', 'fx-heat-copy');
    copy.append(node('p', 'fx-small', `${state?.dailyCountsStart ? `自 ${state.dailyCountsStart} 起统计` : '尚无出行统计，首次出发后开始记录'}；下方时间线仅展示最近 50 条`), hint);
    heatmap.append(calendar, copy);
  }
  function renderHistoryPostcard(entry, generation) {
    const card = node('article', 'fx-polaroid');
    if (imageAvailable(entry)) addImage(card, entry, generation);
    else card.append(node('div', 'fx-paper', field(entry.caption, '把今天的风与青空，寄给未来的自己。')));
    card.append(postmark(entry), node('h3', '', sportName(entry)));
    const place = storyOf(entry).location ?? entry.location;
    card.append(node('p', 'fx-small fx-muted', `📍 ${field(place?.name, '青空旅途')}`), node('p', 'fx-small fx-muted', dateLabel(entry.at)));
    if (imageAvailable(entry)) card.append(node('p', 'fx-caption', field(entry.caption, '把今天的青空收藏起来。')));
    const mood = entry.mood;
    if (mood) {
      const label = typeof mood === 'object' ? mood.label ?? mood.name ?? mood.id : state?.moodOptions?.find(item => item.id === mood)?.label ?? mood;
      if (text(label)) card.append(badge(`心情 · ${label}`, 'fx-mood'));
    }
    return card;
  }
  function renderHistory(generation) {
    const history = recentHistory();
    renderHeatmap();
    historyCount.textContent = `${history.length} 条`;
    locationHistoryProgress.textContent = `\u5730\u6807\u6253\u5361 ${Object.keys(state?.visitedLocations ?? {}).length} / ${sportsFrom(state).reduce((sum, sport) => sum + (sport.locations?.length ?? 0), 0)}`;
    historyBody.replaceChildren();
    historyBody.className = `fx-history ${historyView === 'wall' ? 'fx-history-wall' : 'fx-history-list'}`;
    historyControls.querySelectorAll('button').forEach(item => {
      if (item.dataset.historyView) item.setAttribute('aria-pressed', String(item.dataset.historyView === historyView));
    });
    if (historyNotice) historyBody.append(node('div', 'fx-note', historyNotice));
    if (!history.length) { historyBody.append(empty('暂无历史记录')); return; }
    history.forEach((entry) => {
      if (historyView === 'wall') { historyBody.append(renderHistoryPostcard(entry, generation)); return; }
      const details = node('details', 'fx-history-item');
      const summary = node('summary');
      summary.append(node('span', '', sportName(entry)));
      if (sportTag(entry)) summary.append(node('span', 'fx-muted', sportTag(entry)));
      const place = storyOf(entry).location ?? entry.location;
      if (place) summary.append(node('span', 'fx-badge', `\u{1F4CD} ${field(place.name)} \u00b7 ${field(place.region)}`));
      const when = dateLabel(entry.at);
      if (when) summary.append(node('span', 'fx-muted', when));
      summary.append(node('span', 'fx-muted', `${weatherLabel(entry)} · ${outcomeLabel(entry)}`));
      details.append(summary);
      let rendered = false;
      listeners(details, 'toggle', () => {
        if (!details.open || rendered || !active()) return;
        rendered = true;
        const body = node('div', 'fx-history-body');
        details.append(body);
        renderReceipt(body, entry, true, generation);
      });
      historyBody.append(details);
    });
  }
  function render() {
    if (!active()) return;
    closeViewer();
    const generation = ++renderSequence;
    pruneImages();
    renderSports();
    syncSportSelector();
    renderMap();
    renderExpeditions();
    renderCollections(generation);
    renderDepartureOptions();
    renderHistory(generation);
    receiptBody.replaceChildren();
    if (currentReceipt) {
      renderReceipt(receiptBody, currentReceipt, false, generation);
      receiptBadge.textContent = '已收到';
      receiptBadge.className = 'fx-badge fx-good';
    } else {
      receiptBody.append(empty('点击「随机玩一次」或指定一项运动，回执将在这里显示。'));
    }
    releaseDetachedListeners();
    setBusy();
  }
  function validateState(next) {
    if (next?.ok !== true || !Array.isArray(next.sports) || !Array.isArray(next.history)) throw new Error('state 接口未按约定返回 ok:true、sports 和 history。');
  }
  async function refresh(quiet = false) {
    if (!active() || refreshing || ((playing || changingSports) && !quiet)) return;
    const sequence = ++stateSequence;
    refreshing = true;
    setBusy();
    if (!quiet) { showError(''); actionStatus.textContent = '正在刷新状态…'; }
    try {
      const next = await call('state');
      if (!active() || sequence !== stateSequence) return;
      validateState(next);
      state = next;
      historyItems = null;
      historyNotice = '';
      syncReceipt();
      render();
      try {
        const recent = await call('history', [{ limit: 50 }]);
        if (!active() || sequence !== stateSequence) return;
        if (recent?.ok !== true || !Array.isArray(recent.items)) throw new Error('history 接口未按约定返回 ok:true 和 items。');
        historyItems = recent.items;
      } catch (error) {
        if (!active() || sequence !== stateSequence) return;
        historyNotice = `历史读取失败，暂显示 state.history：${getError(error)}`;
        showError(historyNotice);
      }
      if (!active() || sequence !== stateSequence) return;
      render();
      if (!quiet) actionStatus.textContent = historyNotice ? '状态已更新；历史接口读取失败，请查看错误。' : '状态已更新，可以开始。';
      return true;
    } catch (error) {
      if (!active() || sequence !== stateSequence) return;
      showError(`状态读取失败：${getError(error)}`);
      if (!quiet) actionStatus.textContent = '状态读取失败，可点击刷新重试。';
      if (!state) {
        sportsList.replaceChildren(empty('无法读取运动清单'));
        historyBody.replaceChildren(empty('无法读取历史记录'));
      }
    } finally {
      if (active() && sequence === stateSequence) { refreshing = false; setBusy(); }
    }
  }
  async function changeSport(method, payload) {
    if (!active() || changingSports || playing || refreshing || !state) return;
    changingSports = true;
    stateSequence += 1;
    showError('');
    sportNotice.textContent = '正在保存运动清单…';
    setBusy();
    try {
      const result = await call(method, [payload]);
      if (!active()) return;
      if (result?.ok !== true || (method === 'addSport' ? !result.sport?.id : result.id !== payload.id)) throw new Error('运动接口返回格式无效。');
      if (method === 'addSport') {
        category = '';
        addForm.hidden = true;
        addToggle.setAttribute('aria-expanded', 'false');
        Object.entries(customFields).forEach(([key, input]) => { input.value = key === 'domain' ? 'park' : ''; });
      }
      const refreshed = await refresh(true);
      if (!active()) return;
      sportNotice.textContent = `${method === 'addSport' ? '运动已添加' : '自建运动已删除'}${refreshed ? '，清单已更新。' : '；清单刷新失败，请点击刷新。'}`;
    } catch (error) {
      if (active()) {
        showError(`保存失败：${getError(error)}`);
        sportNotice.textContent = '保存失败，请检查后重试。';
      }
    } finally {
      if (active()) { changingSports = false; setBusy(); }
    }
  }
  async function play(sport, challenge, extra) {
    if (!active() || playing || refreshing || changingSports || !state) return;
    playing = true;
    stopPolling();
    previousRecord = recordKey(state.last);
    receiptRecord = null;
    receiptDryRun = false;
    closeViewer();
    currentReceipt = null;
    receiptBody.replaceChildren(empty('正在等待本次执行回执…'));
    releaseDetachedListeners();
    showError('');
    notice.textContent = '';
    actionStatus.textContent = sport !== undefined ? `正在执行 ${sport}…` : '正在随机执行…';
    receiptBadge.textContent = '执行中';
    receiptBadge.className = 'fx-badge';
    setBusy();
    try {
      const params = sport !== undefined ? { sport } : {};
      const challengeWeather = challenge?.weatherId && weatherOptions.some(([id]) => id === challenge.weatherId) ? challenge.weatherId : '';
      if (challengeWeather) params.weather = challengeWeather;
      else if (weatherOptions.some(([id]) => id === weatherSelect.value)) params.weather = weatherSelect.value;
      if (gearSelect.value && state.unlockedGear?.includes(gearSelect.value)) params.gear = gearSelect.value;
      if (moodSelect.value && state.moodOptions?.some(item => item.id === moodSelect.value)) params.mood = moodSelect.value;
      if (selectedPackItemId && state.packItems?.some(item => item.id === selectedPackItemId)) params.packItemId = selectedPackItemId;
      const location = selectedLocation();
      if (extra?.locationId) params.locationId = extra.locationId;
      else if (location && (!sport || sport === selectedSportId)) params.locationId = location.id;
      if (extra?.expeditionId) params.expeditionId = extra.expeditionId;
      const result = await call('play', [params]);
      if (!active()) return;
      const entry = result?.receipt;
      if (result?.ok !== true || !entry || typeof entry !== 'object' || !entry.sport || !('draw' in entry)) throw new Error('play 接口未按约定返回 ok:true 和 receipt。');
      currentReceipt = entry.generatedImage?.name ? { ...entry, image: entry.generatedImage.name } : entry;
      receiptDryRun = result.dryRun === true || entry.dryRun === true;
      render();
      actionStatus.textContent = receiptDryRun ? '试运行完成，不保存本次进度。' : '本次体验已完成，正在更新手账。';
      await refresh(true);
      startPolling();
    } catch (error) {
      if (!active()) return;
      showError(`执行失败：${getError(error)}`);
      actionStatus.textContent = '执行失败，请查看错误后重试。';
      receiptBadge.textContent = '执行失败';
      receiptBadge.className = 'fx-badge fx-bad';
      receiptBody.replaceChildren(empty('未收到本次回执。可查看历史，或在确认服务端执行情况后重试。'));
    } finally {
      if (active()) { playing = false; setBusy(); }
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopPolling();
    stateSequence += 1;
    renderSequence += 1;
    journeyLoads.forEach(cancel => cancel());
    objectURLs.forEach((url) => view?.URL?.revokeObjectURL(url));
    objectURLs.clear();
    imageCache.clear();
    releaseDetachedListeners(true);
    currentReceipt = null;
    historyItems = null;
    sessionStories.clear();
    state = null;
    if (panel.parentNode === root) root.removeChild(panel);
    if (style.parentNode === root) root.removeChild(style);
    signal.removeEventListener('abort', dispose);
  }
  // The lifecycle hook listens to abort itself; using that signal as its own
  // removal signal would remove this hook before the abort event is delivered.
  signal.addEventListener('abort', dispose, { once: true });
  if (typeof ctx.own === 'function') ctx.own(dispose);
  refresh();
  return dispose;
}

export default { panels: { play: { title: '玩一次', mount } } };
