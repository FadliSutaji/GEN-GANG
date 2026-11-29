function parseYoutubeId(link) {
    let url;
    try { url = new URL(link); } catch { return null; }
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    let id;
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) {
        if (url.pathname === '/watch') id = url.searchParams.get('v');
        else id = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1];
    }
    return typeof id === 'string' && /^[\w-]{11}$/.test(id) ? id : null;
}

let youtubeApi, youtubeLayer, youtubePlayer, youtubeTimer;
function loadYoutubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!youtubeApi) youtubeApi = new Promise((resolve,reject) => {
        const script = document.createElement('script');
        const timeout = setTimeout(fail, 15000);
        function fail() {
            clearTimeout(timeout);
            script.remove();
            youtubeApi = null;
            reject(new Error('YouTube gagal dimuat. Cek koneksi lalu pilih channel lagi.'));
        }
        window.onYouTubeIframeAPIReady = () => { clearTimeout(timeout); resolve(window.YT); };
        script.onerror = fail;
        script.src = 'https://www.youtube.com/iframe_api';
        document.head.append(script);
    });
    return youtubeApi;
}
function closeYoutube() {
    clearInterval(youtubeTimer);
    youtubePlayer?.destroy?.();
    youtubePlayer = null;
    youtubeLayer?.remove();
    youtubeLayer = null;
    document.dispatchEvent(new Event('youtube-time'));
}
async function openYoutube(id) {
    const layer = document.createElement('div');
    layer.className = 'youtube-screen';
    const mount = document.createElement('div');
    layer.append(mount);
    document.querySelector('.tv').append(layer);
    youtubeLayer = layer;
    function notice(message) {
        if (youtubeLayer !== layer) return;
        const note = el('fullscreen-note');
        note.textContent = message;
        note.hidden = false;
    }
    try {
        const api = await loadYoutubeApi();
        if (youtubeLayer !== layer) return;
        youtubePlayer = new api.Player(mount,{
            width:'100%',height:'100%',videoId:id,
            playerVars:{playsinline:1,origin:location.origin,fs:0},
            events:{
                onReady(e){ if(youtubeLayer===layer) e.target.playVideo(); },
                onAutoplayBlocked(){notice('Tekan Putar di remote untuk memulai video.');},
                onError(){notice('Video gagal diputar. Periksa izin penyematan dan akses video di YouTube.');},
                onStateChange(e){if(youtubeLayer===layer && e.data===0) watched.add(current);}
            }
        });
        youtubeTimer=setInterval(()=>document.dispatchEvent(new Event('youtube-time')),250);
    } catch(error){notice(error.message);}
}
function mediaDuration(){return youtubeLayer ? youtubePlayer?.getDuration?.() || 0 : video.duration;}
function mediaPosition(){return youtubeLayer ? youtubePlayer?.getCurrentTime?.() || 0 : video.currentTime;}
function togglePlayback(){
    if(youtubeLayer){
        if(youtubePlayer?.getPlayerState?.()===1) youtubePlayer.pauseVideo();
        else youtubePlayer?.playVideo?.();
    } else if(video.paused) video.play().catch(()=>{});
    else video.pause();
}
