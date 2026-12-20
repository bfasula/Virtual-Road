import {
    parseXML,
    gpxArray,
    youtubeVideoId,
    resetYoutubeVideoId
} from './parsegpx.js';
import {
    logger
} from './cyclecomputer.js';
import {
    nearlyEqual
} from './utils.js';
window.playVideo = playVideo
window.pauseVideo = pauseVideo
window.slowVideo = slowVideo
window.speedVideo = speedVideo
window.selectVideo = selectVideo
window.openFullscreen = openFullscreen
var myVideo = document.getElementById("myVid");
//var youtubePlayer = document.getElementById("youtubePlayer");
var youtubePlayer = null;
export var gpxfile;
export let syncsGreater = 0;
export let syncsLess = 0;
export let videoDirectory = "Videos/";
//export let youtubePlayer;

export function selectVideo() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = ['.mp4', 'MP4']

    input.onchange = e => {
        /*
    file.name // the file's name including extension
file.size // the size in bytes
file.type // file type ex. 'application/pdf'
*/
        const file = event.target.files[0]; // Get the selected file
        if (file) {
            const videoURL = URL.createObjectURL(file); // Create an object URL
            const videoPlayer = document.getElementById('myVid');
            videoPlayer.src = videoURL; // Set the video source
            //videoPlayer.play(); // Auto-play the video
            //resetYoutubeVideoId();
        }


    }

    input.click();

}

export function selectVideo2() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = ['.mp4', 'MP4']

    input.onchange = e => {
        /*
    file.name // the file's name including extension
file.size // the size in bytes
file.type // file type ex. 'application/pdf'
*/
        let file = e.target.files[0];
        logger(5, "File selected " + file);
        //document.getElementById('myVid').innerHTML = file.name;
        document.getElementById("myVid").src = videoDirectory + file.name;

        //myVideo = file.name;
        myVideo = document.getElementById("myVid");
        logger(5, "filename " + file.name);
        logger(5, "new file " + myVideo.innerHTML)
        gpxfile = (file.name).replace("mp4", "gpx");
        logger(5, "gpx file " + gpxfile);
        var newfile = new File(["foo"], gpxfile, {
            type: "text/plain",
        });

        //parseXML(videoDirectory+gpxfile);
        // parseXML(newfile)
        logger(5, "gpxArray " + gpxArray);
        //openFullScreen();
        //resetYoutubeVideoId();

    }

    input.click();

}

export function openFullscreen() {
    myVideo = document.getElementById("myVid");
    if (myVideo.requestFullscreen) {
        myVideo.requestFullscreen();
    } else if (myVideo.webkitRequestFullscreen) { /* Safari */
        myVideo.webkitRequestFullscreen();
    } else if (myVideo.msRequestFullscreen) { /* IE11 */
        myVideo.msRequestFullscreen();
    }
}
export function playVideo() {
    //myVideo.innerHTML = "TBLoop.MP4"
    logger(3,"youtube videoid " + youtubeVideoId);
    logger(5, "***Starting video");
    myVideo.muted = true;
    //myVideo.volume=0;
    if (youtubeVideoId == null) {
        myVideo.play();
    } else {
        youtubePlay();
    }
}
export function pauseVideo() {
    logger(5, "***Pausing video");
    if (youtubeVideoId == null) {
        myVideo.pause();
    } else {
        youtubePause();
    }
}
export function slowVideo() {
    myVideo.playbackRate = .5;
}
export function speedVideo() {
    myVideo.playbackRate = 1.25;
}
/*
function logger(5,text) {
    console.log("playvideo:"+text);
    }
    */


export function changeVideoSpeed(rate, gpxseconds, currentSeconds) {
    logger(5, "changeVideoSpeed:playbackrate " + rate);

    let diff;
    if (youtubeVideoId == null) {
        diff = myVideo.currentTime - gpxseconds;
    } else {
        diff = youtubePlayer.getCurrentTime() - gpxseconds;
    }
    if (diff > 1) { // fast
        rate = rate - diff / 10;
    } else if (diff < -1) { // slow
        rate = rate + diff / 10;
    }

    if (rate < 0.10) {
        rate = 0.10;
    }
    if (rate > 2.0) {
        rate = 2.0;
    }
    logger(5, "changeVideoSpeed:playbackrate " + rate);
    if (youtubeVideoId == null) {
        myVideo.playbackRate = rate
    } else {
        youtubeSetSpeed(rate);
    }

}
export function seekVideo(gpxseconds, syncSeconds) {
    var diff = 0;
    //player.getDuration();    // total length
    if (youtubeVideoId == null) {
        diff = myVideo.currentTime - gpxseconds;
    } else {
        diff = youtubePlayer.getCurrentTime() - gpxseconds;
    }
    if (diff < -syncSeconds) { // videos too slow
        syncsLess++;
    }
    if (diff > syncSeconds) { // videos too fast
        syncsGreater++;
    }
    diff = Math.abs(diff);
   //  logger(5,"**********seekVideo:gpxsec " + gpxseconds + " video time " + myVideo.currentTime + "youtube time "+youtubePlayer.getCurrentTime()+ " diff " + diff
 //            +"syncs< "+syncsLess + " syncs> "+syncsGreater);
    if (diff > syncSeconds) {
        if (youtubeVideoId == null) {
            myVideo.currentTime = gpxseconds;
        } else {
            youtubeSeekVideo(gpxseconds);
        }
        logger(5, "****Syncing video " + gpxseconds + " diff " + diff);
    }
}
export function fastSeekVideo(gpxseconds) {

    if (Math.abs(myVideo.currentTime - gpxseconds) > 5) {
        myVideo.fastSeek(gpxseconds)
    }
}



export function onYouTubeIframeAPIReady2(id) {
    if (youtubePlayer) {
        youtubePlayer.cueVideoById({
            videoId: id,
        });
        return; // already created
    }
    youtubePlayer = new YT.Player('youtubePlayer', {
        height: '800',
        width: '1600',
        videoId: id,
        playerVars: {
            controls: 0,
            mute: 1,
            modestbranding: 1,
            rel: 0
        },
        events: {
            onReady: onPlayerReady,
            onStateChange: onPlayerStateChange
        }
    });


}

function resizePlayer() {
    const width = window.innerWidth;
    const height = width * 9 / 16;
    if (youtubePlayer !== undefined && youtubePlayer != null) {
        youtubePlayer.setSize(width, height);
    }
}

window.addEventListener('resize', resizePlayer);

function fitToScreen() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = 16 / 9;

    let width, height;

    if (w / h > aspect) {
        height = h;
        width = h * aspect;
    } else {
        width = w;
        height = w / aspect;
    }

    youtubePlayer.setSize(width, height);
}


function onPlayerReady(event) {
    //event.target.playVideo();
    //fitToScreen();
    resizePlayer();
    logger(5, "Youtube player ready");
}

function onPlayerStateChange(event) {
    if (event.data === YT.PlayerState.ENDED) {
        logger(5, "Youtube Video finished");
    }
}

export function youtubePlay() {

    youtubePlayer.playVideo();
}

export function youtubePause() {
    youtubePlayer.pauseVideo();
}


export function youtubeSetSpeed(speed) {

    logger(5, "Using speed " + speed);
    //youtubePlayer.setPlaybackRate(getClosestPlaybackRate(Number(speed)));
    setNearestPlaybackRate(Number(speed));
}

let lastSpeed = 0.0;

function setNearestPlaybackRate(rate) {
    if (!youtubePlayer || !youtubePlayer.getAvailablePlaybackRates) return;

    const rates = youtubePlayer.getAvailablePlaybackRates();
    if (!rates.length) return;

    const nearest = rates.reduce((a, b) =>
        Math.abs(b - rate) < Math.abs(a - rate) ? b : a
    );
    logger(5, "Using rate " + nearest);
    //youtubePlayer.setPlaybackRate(nearest);
    if (nearlyEqual(nearest, lastSpeed) == true) {
        logger(5, "Ignore same speed change");
        return;
    };
    lastSpeed = nearest;
    safeSetRate(nearest);
}

let lastSetRate = 0;

function safeSetRate(rate) {
    const now = Date.now();
    if (now - lastSetRate > 1000) { // 1 second
        youtubePlayer.setPlaybackRate(rate);
        lastSetRate = now;
    }
}



export function youtubeSetVideoId(id) {
    logger(5, "Video id " + id);
    //youtubePlayer.loadVideoById(id);
    youtubePlayer.cueVideoById(id);
};

export function youtubeSeekVideo(seconds) {
    //youtubePlayer.seekTo(seconds, true);
    safeSeek(seconds);
}
let lastSeek = 0;

function safeSeek(seconds) {
    const now = Date.now();
    if (now - lastSeek > 1000) { // 1 second
        logger(5, "safeSeek " + seconds);
        youtubePlayer.seekTo(seconds, true);
        lastSeek = now;
    }
}


export function youtubeExtractVideoId(url) {
    const match = url.match(
        /(?:youtube\.com\/.*v=|youtu\.be\/)([^&?/]+)/);
    return match ? match[1] : null;
}

// Example
const id = youtubeExtractVideoId(
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
);

//player.loadVideoById(id);