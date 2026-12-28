import {
    appStart,
    totalSeconds,
    addGPSPoint,
    startTimer,
    updateProgress,
    logger,
    videoSeconds2add,
    trainerDifficulty
} from './cyclecomputer.js';
import {
    gpxArray,
    findGPX,
    printGPX,
    GPXPoint
} from './parsegpx.js';
import {
    playVideo,
    pauseVideo,
    changeVideoSpeed,
    seekVideo,
    syncsGreater,
    syncsLess
} from './playvideo.js';
import {
    updateMarkerOL
} from './minimap.js';
var totalSpeed = 0;
var totalSpeedValues = 0;
var totalRPM = 0;
var totalRPMValues = 0;
var totalStride = 0;
var totalStrideValues = 0;
var initDistance = -1;
var gpsArray;
let gpsIndex = 0;
let syncSeconds = 5;
let grade = 0;
let elevation = 0;
let mph = 0;
let appPaused = 0;
let lapCounter = 0;
let initialDistance = 0;

export function printRSC(event) {


    logger(3, "printRSC");
    if (gpsArray === undefined) {
        //appStart=false;
         document.getElementById('speedl').innerHTML="min/mi";
        document.getElementById('avespeedl').innerHTML="min/mi";
        gpsArray = Array((gpxArray.length) * 10);
        console.log("gpxArray length " + gpxArray.length);
        initialDistance = Number(document.getElementById('initialdistance').value)
        logger(5, "initialDistance " + document.getElementById('initialdistance').value);
      //startTimer();
        if (initialDistance > 0) {
            let i = findGPX(initialDistance * 1609.344);
            let gpxSeconds = gpxArray[i].seconds - gpxArray[0].seconds;
            seekVideo(gpxSeconds, syncSeconds);
        }
    }

    let i = 0;
    const bits1 = event.target.value.getUint8(i++, true)
    i = 1;
    let mps = event.target.value.getUint16(i, true)
   

    i += 2;

    let rpm = event.target.value.getUint8(i, true);
    document.getElementById('rpm').innerHTML = rpm.toFixed(0);
    //txtRPM.setText(String.format(Locale.US, "%d", cscdata.rpm));
    logger(5, "RCS cadence " + rpm);

    if (appStart) {
        totalRPM += rpm;
        totalRPMValues++;
        let arpm = totalRPM / totalRPMValues;
        logger(5, "RCS ave cadence " + arpm);
        document.getElementById('averpm').innerHTML = arpm.toFixed(0);
        //txtARPM.setText(String.format(Locale.US,"%.1f",cscdata.arpm));
    }
    i += 1;

    let stride = (event.target.value.getUint16(i, true) / 2.54) / 2.0; // inches
    //  cscdata.stride *= cscdata.runCalibrationFactor;
    document.getElementById('watts').innerHTML = stride.toFixed(0);
    document.getElementById('wattsl').innerHTML = "Stride";
    //txtRPM.setText(String.format(Locale.US, "%d", cscdata.rpm));
    logger(5, "rcs stride " + stride);
    if (appStart) {
        totalStride += stride;
        totalStrideValues++;
        let aStride = totalStride / totalStrideValues;
        document.getElementById('avewatts').innerHTML = aStride.toFixed(0);
        logger(5, "RCS ave stride " + aStride);
        //txtARPM.setText(String.format(Locale.US,"%.1f",cscdata.arpm));
    }

    i += 2;


    let meters = event.target.value.getUint32(i, true) / 10.0;
   
    processData(mps,meters);
}

// mps, meters
export function processData(mps,meters) {
     let speed = mps / 256 * 2.236936; // mph
     let distance = meters / 1609.344; // miles
     logger(5," rcs miles " +distance);
    //cscdata.speed *= cscdata.runCalibrationFactor;

    logger(5, "RCS mph" + speed);
    //cscdata.distance *= cscdata.runCalibrationFactor;
    if (initDistance < 0.0) {
        initDistance = distance;
    }
    distance -= initDistance; // runpod doesn't start with zero

    //txtRPM.setText(String.format(Locale.US, "%d", cscdata.rpm));
    logger(5, " rcs mod distance " + distance);
    document.getElementById('distance').innerHTML = distance.toFixed(2);
    let distancem = (distance * 1609.344 - (lapCounter * gpxArray[gpxArray.length - 1].distance)); // miles to meters
    let index = findGPX(distancem);
    logger(5, "distancem " + distance * 1609.344 + " index= " + index);
    if (index < gpxArray.length - 1 && index >= 0) {

        grade = gpxArray[index + 1].smoothGrade;
        document.getElementById('grade').innerHTML = (grade * 100.0).toFixed(2);

        if ((grade * 100.0) > 0.0) {
            speed = speed - 0.20 * grade;
        }
        if ((grade * 100.0) < 0.0) {
            speed = speed - 0.10 * grade;
        }
 

    } else {
        if (initialDistance > 0) {
            logger(5, "route ended");
            //stopTime();
            startTimer();
            appStart = false;
            //window.alert("Route ended");
            return;
        } else {
            lapCounter++;
            //window.alert("lap ended");
            logger(5, "lap " + lapCounter);
            seekVideo(0, syncSeconds);
            i = 0;
            return;
        }
    }
    
    
    if (index < gpxArray.length - 1 && index >= 0) {
        elevation = gpxArray[index].ele;
        mph = gpxArray[index].mps * 2.237;
        const currentDate = new Date();
        const gpsTime = currentDate.toISOString(); //"2011-10-05T14:48:00.000Z"


        let p1 = new GPXPoint(gpxArray[index].lat, gpxArray[index].lon, gpxArray[index].ele,
            gpxArray[index].smoothEle, gpxArray[index].secs, gpxArray[index].grade, gpxArray[index].smoothGrade,
            gpxArray[index].totaldistancem, gpxArray[index].mps, gpsTime, 0, 0);
        console.log("index " + index + " Lat " + p1.lat);

        // gpsArray[gpsIndex++]=p1;
        addGPSPoint(gpxArray.length * 10, gpxArray[index].lat, gpxArray[index].lon, gpxArray[index].ele,
            gpxArray[index].secs, gpxArray[index].grade,
            gpxArray[index].totaldistancem, gpxArray[index].mps, gpsTime);
        //console.log("Lat "+p1.lat + " " + gpsArray[gpsIndex-1].lat);
        updateMarkerOL(gpxArray[index].lat, gpxArray[index].lon);
        updateProgress(gpxArray[index].totaldistancem, gpxArray[gpxArray.length - 1].distance);
    }

    //document.getElementById('speed').innerHTML = speed.toFixed(1); 
    document.getElementById('speed').innerHTML = mph2minpermile(speed);
    

    if (speed >= 1.0) {
        if (appPaused == 1) {
            appPaused = 0;
            startTimer();
            logger(5, "Starting");
        }
    } else { // < 1
        if (appPaused == 1) {} else {
            appPaused = 1;
            startTimer();
            logger(5, "Pausing");
        }
    }
    if (appStart) {
        let gpxSeconds = gpxArray[index].seconds - gpxArray[0].seconds + videoSeconds2add;
        seekVideo(gpxSeconds, syncSeconds);
        let ratio = speed / 15.0;

        if (mph > 0) {
            ratio = (speed / mph);
        }
        logger(5, "i " + index + "velocity (mph)" + speed + " mph " + mph + " ratio " + ratio +
            "secs " + totalSeconds + " gpx secs " + gpxSeconds);
        changeVideoSpeed(ratio, totalSeconds)
        totalSpeed += speed;
        totalSpeedValues++;
        let aspeed = totalSpeed / totalSpeedValues;
        //txtASpeed.setText(String.format(Locale.US,"%.1f",cscdata.aspeed));
        logger(5, "RCS ASpeed " + aspeed);
        //document.getElementById('avespeed').innerHTML = aspeed.toFixed(1);
        document.getElementById('avespeed').innerHTML = mph2minpermile(aspeed);
    }
    //i += 4;
    //let walk= event.target.value.getUint16(i,true);
    // console.log( " walk/run " + walk);
    let effectiveGrade = (grade * 100.0) * (trainerDifficulty / 100.0);
    return effectiveGrade;
}

function mph2minpermile(mph) {
    logger(5,"mph "+mph);
  
    if (mph <= .01) { return "00:00";}
    const minutesPerMile = 60 / mph;
    const minutes = Math.floor(minutesPerMile);
    const seconds = Math.round((minutesPerMile - minutes) * 60);
 
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
   
}

