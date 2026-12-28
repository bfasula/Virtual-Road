import {
	runPod,
	initializeRoute,
	bMetric,
	maximumIncline,
	minimumIncline,
	setWindResistance,
	setRollingResistance,
	logger
} from './cyclecomputer.js';
import {
	updateMapOL
} from './minimap.js';
import {
	videoDirectory,
	youtubeSetVideoId,
	onYouTubeIframeAPIReady2
} from './playvideo.js';
import {
    calcBearing
} from './util.js';

window.selectGPX = selectGPX

let bRemoveStoppedLocation=false;
let nElevations = 7;
var lastElevations = Array(0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
let nGrades = 7;
var lastGrades = Array(0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
let nMps = 5;
let mps2mph = 2.236936;
var lastMps = Array(0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
let gpxIndex = 0;
let km2miles = 0.6213712;
let m2feet = 3.28084;

export var gpxFilename = "";
export var loopRoute = false;
export var youtubeVideoId = null;
export var gpxTitle = "";
var gpxText;
var gpxPoints = [];
var classifyResult;
var hoverText;
var bUsedRideList;

//window.loadGPX=loadGPX;
//export async function loadGPX() {
//    fetchFileFromServer('/gpxfiles/70 minute Indoor Cycling 4 Hill WorkoutUT.gpx');
//    }
export async function fetchGPXFromServer(url, description) {
	try {
        bUsedRideList=true;
		const gpxText = await fetch(url);
        gpxPoints = [];
   
		// Check if the request was successful
		if (!gpxText.ok) {
			throw new Error(`HTTP error! status: ${gpxText.status}`);
		}
		gpxIndex = 0;
		initializeRoute();


		logger(5,"Fetch " + url);
		let fname = url.replace("gpxfiles/", "");
		//fname=fname.replace(".gpx", "");
		fname = "  " + fname;
		// Read the response body as text
		const fileContent = await gpxText.text();

		//logger(5,fileContent);
		gpxFilename = {
			name: fname
		};
		logger(5,"gpxFilename " + gpxFilename);
		if (gpxFilename.name.indexOf("Loop") >= 0) {
			////////  if (filename.indexOf("Loop")  >= 0) {
			loopRoute = true;
			logger(5,"Loop Route ");
		}
        /*
        // Example: parse GPX first (using toGeoJSON)
const xml = new DOMParser().parseFromString(gpxString, "text/xml");
const geojson = toGeoJSON.gpx(xml);

// Extract points (assuming one main track)
const points = geojson.features[0].geometry.coordinates.map(coord => ({
  lon: coord[0],
  lat: coord[1],
  ele: coord[2] || 0   // elevation may be missing → fallback 0 or use DEM lookup
}));

//const result = classifyRouteFromGPXPoints(points);
//logger(5,result);
// → { category: "rolling hills", details: { ... } }
*/
        
		processXML(fileContent, {
			name: fname
		}, description);
   
        
		return fileContent;

	} catch (error) {
		console.error("Could not fetch the file:", error);
	}
}



// Example usage:
///fetchFileFromServer('/files/data.txt');


export function resetYoutubeVideoId() {
	youtubeVideoId = null;
}
export function selectGPX() {
     bUsedRideList=false;
	var input = document.createElement('input');
	input.type = 'file';
	input.accept = ['.gpx', 'GPX']

	input.onchange = e => {
		/*
    file.name // the file's name including extension
file.size // the size in bytes
file.type // file type ex. 'application/pdf'
*/
		let file = e.target.files[0];
		logger(5,"File selected " + file);
		//document.getElementById('myVid').innerHTML = file.name;
		//document.getElementById("myVid").src=videoDirectory+file.name;

		//myVideo = file.name;
		//myVideo = document.getElementById("myVid");
		logger(5,"filename " + file.name);
		//logger("new file " + myVideo.innerHTML)
		let gpxfile = (file.name);
		logger(5,"gpx file " + gpxfile);

		////////////parseXML(videoDirectory+gpxfile);
		parseXML(file);
		logger(5,"gpxArray " + gpxArray);
		//openFullScreen();

	}
	input.click();

}


export class GPXPoint {
	constructor(lat, lon, ele, smoothEle, seconds, grade, smoothGrade, distance, mps, gpsTime, hr, power,rpm, bearing) {
		this.lat = lat;
		this.lon = lon;
		this.ele = ele;
		this.smoothEle = smoothEle;
		this.seconds = seconds;
		this.grade = grade;
		this.smoothGrade = smoothGrade;
		this.distance = distance;
		this.mps = mps;
		this.gpsTime = gpsTime;
		this.hr = hr;
		this.power = power;
		this.rpm = rpm;
        this.bearing = bearing;
	}
}

export function printGPX(i) {
    if (i < 0) {return;}
	logger(5,"i " + i +
		" lat " + gpxArray[i].lat +
		" lon " + gpxArray[i].lon +
		" ele " + gpxArray[i].ele +
		" smoothEle " + (gpxArray[i].smoothEle).toFixed(2) +
		" seconds " + gpxArray[i].seconds +
		" grade " + (gpxArray[i].grade * 100.0).toFixed(2) +
		" smooth grade " + (gpxArray[i].smoothGrade * 100.0).toFixed(2) +
		" meters " + gpxArray[i].distance.toFixed(2) +
		" miles " + (gpxArray[i].distance / 1609.344).toFixed(2) +
		" mps " + gpxArray[i].mps.toFixed(2) +
		" mph " + (gpxArray[i].mps * 2.236936).toFixed(2) +
		" time " + gpxArray[i].gpsTime +
    " hr " + gpxArray[i].hr +
    " power " + gpxArray[i].power +
    " rpm " + gpxArray[i].rpm +
    " bearing " + gpxArray[i].bearing.toFixed(2));
}
export function printGPX2(i) {
    if (i < 0) {return;}
	logger(5,"i " + i +
		" lat " + gpxArray2[i].lat +
		" lon " + gpxArray2[i].lon +
		" ele " + gpxArray2[i].ele +
		" smoothEle " + (gpxArray2[i].smoothEle).toFixed(2) +
		" seconds " + gpxArray2[i].seconds +
		" grade " + (gpxArray2[i].grade * 100.0).toFixed(2) +
		" smooth grade " + (gpxArray2[i].smoothGrade * 100.0).toFixed(2) +
		" meters " + gpxArray2[i].distance.toFixed(2) +
		" miles " + (gpxArray2[i].distance / 1609.344).toFixed(2) +
		" mps " + gpxArray2[i].mps.toFixed(2) +
		" mph " + (gpxArray2[i].mps * 2.236936).toFixed(2) +
		" time " + gpxArray2[i].gpsTime +
    " hr " + gpxArray2[i].hr +
    " power " + gpxArray2[i].power +
    " rpm " + gpxArray2[i].rpm +
    " bearing " + gpxArray2[i].bearing.toFixed(2));
}
export function updateGPXArray(i, time) {
	let p1 = new GPXPoint(gpxArray[i].lat, gpxArray[i].lon, gpxArray[i].ele, gpxArray[i].smoothEle, gpxArray[i].secs, gpxArray[i].grade, gpxArray[i].smoothGrade, gpxArray[i].totaldistancem, gpxArray[i].mps, gpxArray[i].gpsTime, gpxArray[i].power, gpxArray[i].hr, gpxArray[i].rpm, gpxArray[i].bearing);
	gpxArray[i] = p1;
}
export function getGPS() {
	let activity = "Ride";
	if (runPod) {
		activity = "Run";
	}
	logger(5,"Gpx length " + gpxIndex);
	/*
	<?xml version="1.0" encoding="UTF-8"?><gpx version="1.0"><name>Bike Ride</name><trk><name>Bike Ride</name><type>Ride</type><trkseg>
	 <trkpt lat="41.2709750" lon="-72.7752570">
	        <ele>7.3</ele>
	        <time>2022-08-28T15:02:28Z</time>
	        */
	let text = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>" +
		"<gpx version=\"1.0\">" +
		"<name>" +
		activity +
		"</name>" +
		"<trk>" +
		"<name>" +
		activity +
		"</name><type>" + activity + "/type><trkseg>\n";
	let footer =
		"</trkseg>" +
		"</trk>" +
		"</gpx>";;
	for (let j = 0; j < gpxIndex - 1; j++) {
		text += "<trkpt lat=\"" + gpxArray[j].lat + "\" " + "lon=\"" + gpxArray[j].lon + "\">";
		text += "<ele>" + gpxArray[j].ele + "</ele>";
		text += "<time>" + gpxArray[j].gpsTime + "</time>";
		text += "</trkpt>\n";
		printGPX(j);
	}
	text += footer;
	return text;
}
export var gpxArray;
var gpxArray2;
//export var gpsArray ;
function timeToSeconds(datetime) {
	//1970-01-01T00:00:00.000Z
	const myArray = datetime.split("T");
	const tArray = myArray[1].split(":");
	const hrs = Number(tArray[0]);
	const mins = Number(tArray[1]);
	const secs = Number(tArray[2].replace("Z", ""));
	const tsecs = hrs * 3600 + mins * 60 + secs;
	//logger(5,hrs + " " + mins + " " + secs + " "+tsecs);
	return tsecs;
}
function secondsToTime(secs) {
    let dateObj = new Date(secs * 1000);

    let hours = dateObj.getUTCHours();
    let minutes = dateObj.getUTCMinutes();
    let seconds = dateObj.getUTCSeconds();

return hours.toString().padStart(2, '0') + ':' +
    minutes.toString().padStart(2, '0') + ':' +
    seconds.toString().padStart(2, '0');
    }

export async function parseXML(filename) {
	// XML String:
	logger(3,"parseXML " + filename);
	gpxFilename = filename;
	initializeRoute();

	if (filename.name.indexOf("Loop") >= 0) {
		////////  if (filename.indexOf("Loop")  >= 0) {
		loopRoute = true;
		logger(5,"Loop Route ");
	}
	// parse an XML string and get the value of a specific attribute
	//var s1 = "<trkseg><trkpt lat=\"41.71877\" lon=\"12.67855\"><ele>429.4</ele><time>1970-01-01T00:00:00.000Z</time></trkpt>\n";
	//var s2 = "<trkpt lat=\"42.71877\" lon=\"12.67855\"><ele>529.4</ele><time>1970-01-01T00:00:01.000Z</time></trkpt>\n</trkseg>";
	////////var xmlString;
	logger(3,filename);
	//var response;
	gpxIndex = 0;
	try {


		////////response = await fetch(filename);


		let fr = new FileReader();
		fr.onload = function() {
			gpxText = fr.result;
			//        logger(5,"response ");
			//logger(5,response);
			processXML(gpxText, filename, filename.name);
		}
		await fr.readAsText(filename);
		/*****
         response = new FileReader();
            response.readAsText(filename);
      if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }        
    
           
        
   
      let    s1 = await response.text();
    ***********/
	} catch (error) {
		console.error('Error loading XML:', error);


	}
}

function processXML(response, file, description) {
	//  const result = calculateRealisticClimbingFromGPX(response);
    
    const points = calculateClimbingFromGPX2(response);
    classifyResult = classifyRouteFromGPXPoints(points);
    logger(3,classifyResult);
  
    logger(3,Text);
     hoverText= "Distance "+classifyResult.details.totalDistance + ","+
        "ascent "+classifyResult.details.ascent+ ","+
      "descent "+classifyResult.details.descent+ ","+
      "netElevation "+classifyResult.details.netElevation+ ","+
      "uphillPercent "+classifyResult.details.uphillPercent+ ","+
      "downhillPercent "+classifyResult.details.downhillPercent+ ","+
      "flatPercent "+classifyResult.details.flatPercent+ ","+
      "reversalCount "+classifyResult.details.reversalCount;
    logger(3,hoverText);
    logger(3,"youtube videoid " + youtubeVideoId);
    /*
	const result = calculateClimbingFromGPX(response);
	logger(5,`Elevation gain: ${result.totalClimb} m`);
	logger(5,`Elevation loss: ${result.totalDescent} m`);
    */
    
	let filename = file.name;
	let s1 = response;

	let str1 = s1.indexOf("<name>");
	let end1 = s1.indexOf("</name>");
	var nameString = s1.slice(str1 + "<name>".length, end1);
	///////logger(5,"Xml name=" + nameString);
	const nArray = nameString.split(":");
    gpxTitle=nArray[0];
	var length = nArray.length;
	logger(3,length);
	let videoSyncSeconds = 0;
	if (length > 1) {
		videoSyncSeconds = nArray[1];
		logger(3,"video sync seconds " + videoSyncSeconds);
		document.getElementById('secs2add').value = videoSyncSeconds;
	}
	if (length > 2) {

		youtubeVideoId = nArray[2];
		onYouTubeIframeAPIReady2(youtubeVideoId);
		logger(3,"youtube videoid " + youtubeVideoId);
		//youtubeSetVideoId(youtubeVideoId);
	}
	if (length > 3) {

		setRollingResistance(nArray[3]);
		logger(3,"rolling resistance " + nArray[3]);

	}
	if (length > 4) {

		setWindResistance(nArray[4]);
		logger(3,"wind resistance " + nArray[4]);

	}


	let start = s1.indexOf("<trkseg>");
	let end = s1.indexOf("</trkseg>");
	var xmlString = s1.slice(start, end + "<trkseg>".length);
	let maxInclination = Number(maximumIncline) / 100.0;
	let minInclination = Number(minimumIncline) / 100.0;
	logger(3,"max grade " + maximumIncline + " min grade " + minimumIncline);
	logger(3,"max grade " + maxInclination + " min grade " + minInclination);

	//logger(5,s2);
	var doc = new DOMParser().parseFromString(xmlString, "text/xml");

	var rootElement = doc.documentElement;
	var links = doc.querySelectorAll("trkpt");
	//var children = rootElement.childNodes;
	let lastSmoothEle = 0;
	let lastele = 0;
    let lastSmoothGrade = 0;
	let lastgrade = 0;
	let lastlat = 0;
	let lastlon = 0;
	let totaldistancem = 0;
    let totalSeconds= 0;
	let lastsecs = 0;
	let secs = 0;
    let newsecs= 0;
    let lastnewsecs = 0;
    let starttime = 0;
    let bearing = 0;
	gpxArray2 = Array(links.length);



	//for(var i =0; i< children.length; i++) {
	for (var i = 0; i < links.length; i++) {
		//var child = children[i];
		var child = links[i];
		// <studen> Element
		if (child.nodeType == Node.ELEMENT_NODE) {
			var lat = child.getAttribute("lat");
			var lon = child.getAttribute("lon");
			var eleElement = child.getElementsByTagName("ele")[0];
			var timeElement = child.getElementsByTagName("time")[0];
			//logger(5,"ele size " + ele.length)
			//ele=child.getElementsByTagName("ele").item(0).getTextContent();

			//logger(5,eleElement)
			//  logger(5,timeElement)

			var ele = eleElement.textContent; // meters above sea level


			if (timeElement === undefined) {
				secs = lastsecs + 1;
			} else {
				var mytime = timeElement.textContent;
				secs = timeToSeconds(mytime);
                logger(7,"Time "+mytime+" secs "+secs);
                if (i == 0) {starttime = secs;}
			}

			let distancem = 0
			var grade = 0
			var smoothGrade = 0
			var mps = 0;
           


		    //let smoothEle=smoothElevation(Number(ele), i);
			let smoothEle = smoothElevationLSQ(Number(ele), i);

			if (lastele != 0) {
				distancem = calculateDistance(lat, lon, lastlat, lastlon) * 1000;
                bearing = calcBearing( lastlat, lastlon, lat, lon) ;
               //if (bRemoveStoppedLocation && distancem > 1.0)  {continue;} // remove locations when stopped
				totaldistancem = totaldistancem + distancem
				if (distancem > 0.01) {
					grade = (ele - lastele) / distancem;
				} else {
					grade = 0;
				}
				/*
				if (grade > maxInclination) {
				     grade = maxInclination;
				 }
				 if (grade < minInclination) {
				     grade = minInclination;
				 }
				 */
				//smoothGrade=(smoothEle-lastSmoothEle)/distancem;
				//let origmps=distancem/(secs-lastsecs);
				// mps=smoothMps(origmps,i);
				//smoothEle=smoothElevation(Number(ele), i);
				if (distancem > 0.1) {
					smoothGrade = (smoothEle - lastSmoothEle) / distancem;
				} else {
					smoothGrade = 0;
				}
                smoothGrade=smoothGradient(smoothGrade, i);
				if (smoothGrade > maxInclination) {
					smoothGrade = maxInclination;
				}
				if (smoothGrade < minInclination) {
					smoothGrade = minInclination;
				}
               
				// logger(5,"meters " + distancem + " grade " + grade + " smooth " + smoothGrade);
				mps = distancem / (secs - lastsecs);
                if (lastsecs > 0) {
                totalSeconds += secs-lastsecs;
                    }
				///////////////////////////////mps=smoothMps(mps,i); 12/25/25
				logger(5,"mps "+mps + " netdist " + distancem + " secs " + (secs-lastsecs));
				//constructor(lat, lon, ele,seconds, grade, distance, mps) {


			}
            
            if (bRemoveStoppedLocation ) {
                if (distancem > 1.0) {
                newsecs = lastnewsecs + 1;
                secs = lastsecs + 1;
                    //constructor(lat, lon, ele, smoothEle, seconds, grade, smoothGrade, distance, mps, gpsTime, hr, power,bearing) {
                let p1 = new GPXPoint(lat, lon, ele, smoothEle, secs, grade, smoothGrade, totaldistancem, mps,"","","",bearing);
			    gpxArray2[gpxIndex++] = p1;
                    // printGPX2(gpxIndex-1);
                    }
                
                } else {
                
                 newsecs = lastnewsecs + 1;
                //secs = lastsecs + 1;
               let p1 = new GPXPoint(lat, lon, ele, smoothEle, secs, grade, smoothGrade, totaldistancem, mps, "","","","",bearing);
			    gpxArray2[gpxIndex++] = p1;
               //  printGPX2(gpxIndex-1);
                }
             let point = { lat: lat, lon: lon, ele: ele };
            //let coord = [lat, lon, ele]; // Example coordinates (longitude, latitude)
            //let point = [Number(lat), Number(lon), Number(ele) ]; // 
            gpxPoints.push(point);
            
            
			
			
			 logger(5,i+ " time " +mytime + ",secs "+secs + ",etime "+ secondsToTime(secs-starttime) + ",newetime "+ secondsToTime(newsecs)
			 +",mps "+mps.toFixed(2)  + ",mph " +( mps  * mps2mph).toFixed(2)
			 +",meters "+distancem.toFixed(2)
			   +",totalm "+totaldistancem.toFixed(2)     
			      +",miles "+(totaldistancem/1609.44).toFixed(2)         
			+",lat "+lat
			+",lon "+lon
			+ ",smoothEle "+smoothEle.toFixed(1) 
			+",elevation " +ele
			      +",smoothGrade " + (smoothGrade*100.0).toFixed(2)
			            +",grade " + (grade*100.0).toFixed(2)
              +",bearing " + bearing.toFixed(2));
          
			
           
			lastSmoothEle = smoothEle;
			lastele = ele;
			lastlon = lon;
			lastlat = lat;
			lastsecs = secs;
            lastnewsecs = newsecs;
		}

	} // end loop
    if (bRemoveStoppedLocation)  {
         totalSeconds=newsecs
        } else {
        totalSeconds=secs-starttime;
    }
	logger(3,"total meters " + totaldistancem.toFixed(2));
	logger(3,"total miles " + (totaldistancem / 1000 * .62).toFixed(2));
    logger(3,"total seconds " + totalSeconds);
	logger(3,"total points " + gpxIndex);
	logger(3,"gpxArray size " + gpxArray2.length);
    logger(3,"youtube videoid" + youtubeVideoId+"'");
     gpxArray = Array(gpxIndex);
    for (var i = 0; i < gpxIndex; i++) {
        gpxArray[i]=gpxArray2[i];
        }
    /*
classifyResult = classifyRouteFromGPXPoints(gpxPoints);
logger(5,classifyResult);
    hoverText= "Distance "+classifyResult.details.totalDistance + ","+
        "ascent "+classifyResult.details.ascent+ ","+
      "descent "+classifyResult.details.descent+ ","+
      "netElevation "+classifyResult.details.netElevation+ ","+
      "uphillPercent "+classifyResult.details.uphillPercent+ ","+
      "downhillPercent "+classifyResult.details.downhillPercent+ ","+
      "flatPercent "+classifyResult.details.flatPercent+ ","+
      "reversalCount "+classifyResult.details.reversalCount;
      */
	// for(var i =0; i< gpxArray.length; i++) {
	//     printGPX(i);
	//    }
	//  updateMap(gpxArray[0].lat,gpxArray[0].lon,filename);
	try {
		updateMapOL(s1);
	} catch (error) {
		console.error("Could not fetch the minimap:", error);
	}
	//logger(5,"i = "+findGPX(100.0));
    let routeDesc=description.substring(10,description.length);
     let routeType="";
     if (bUsedRideList === false) {
         routeType = classifyResult.category;
         routeDesc=description;
         logger(3,routeDesc);
         }
    let hours = totalSeconds / 3600.0;
	if (bMetric) {
        logger(5,"parsegpx using metric");
        let kilometers= totaldistancem / 1000;
        let kph = kilometers / hours;
		document.getElementById('pctlbl').innerHTML = "."+ routeDesc + " " + routeType + " - "
            + (kilometers).toFixed(1) + " KM " + kph.toFixed(0) + " KPH";
        logger(3,filename + " " + (kilometers).toFixed(1) + " KM ");
        logger(3,filename + " " + (kph).toFixed(1) + " KPH ");
	} else {
        let miles = totaldistancem / 1609.344;
        let mph = miles / hours;
        document.getElementById('pctlbl').innerHTML = "."+ routeDesc + " "   + routeType + " - "
            + (miles).toFixed(1) + " Miles " +mph.toFixed(0)+ " MPH";
			
		logger(3,filename + " " + (miles).toFixed(1) + " Miles ");
        logger(3,filename + " " + (mph).toFixed(1) + " MPH ");
	}
   
	try {
		drawElevation(hoverText);
	} catch (error) {
		console.error("Could not draw elevation:", error);
	}
    
	return gpxArray;
}

export function drawMap() {
	try {
		updateMapOL(gpxText);
	} catch (error) {
		console.error("Could not fetch the minimap:", error);
	}
}
export function findGPX(distance) {
	logger(5,"finding distance " + distance);
	for (var i = 0; i < gpxArray.length; i++) {
		// logger(5,"i " + i+" lat "+gpxArray[i].lat+" lon "+gpxArray[i].lon+" ele "+gpxArray[i].ele
		//+" seconds "+gpxArray[i].seconds+" grade "+gpxArray[i].grade+" distance "+gpxArray[i].distance+" mps "+gpxArray[i].mps);
		//   
		if (distance > gpxArray[i].distance) {
			continue;
		} else {
			return i;
		}

	}
	return -1;
}


/*
    https://code-builders.com/javascript/how-can-i-calculate-the-distance-between-two-coordinates-(latitude-and-longitude)-in-javascript/
    The formula then computes the differences in latitude and longitude (dLat anddLon), applies the Haversine formula, and calculates the great-circle distance (distance) in kilometers.

Please note that this calculation assumes a perfect spherical Earth, which is a simplification. In practice, the Earth is an oblate spheroid, so for very long distances or high precision, more complex models may be necessary. Additionally, be aware that this calculation does not account for factors like altitude, which may affect the actual distance between two points.
    // Example usage
const distance = calculateDistance(37.7749, -122.4194, 34.0522, -118.2437);
logger(5,distance.toFixed(2) + ' km'); // Output: 559.03 km
    */
function calculateDistance(lat1, lon1, lat2, lon2) {
	const earthRadius = 6371; // Radius of the Earth in kilometers
	const dLat = toRadians(lat2 - lat1);
	const dLon = toRadians(lon2 - lon1);

	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(toRadians(lat1)) *
		Math.cos(toRadians(lat2)) *
		Math.sin(dLon / 2) *
		Math.sin(dLon / 2);

	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	const distance = earthRadius * c;

	return distance;
}

function toRadians(degrees) {
	return degrees * (Math.PI / 180);
}

function smoothMps(mps, i) {


	let smoothMps = mps;

	if (i >= nMps) { // average last 5 grades
		let tMps = 0;
		for (let j = 0; j < nMps; j++) {
			tMps += lastMps[j];
			//  logger(5,"last mps "+j+" " +lastMps[j]);
		}
		smoothMps = tMps / nMps;
		//logger(5,"tmps " + tMps + "  smooth " + smoothMps);
	}
	//for (let j=1; j<nElevations; j++) { // shift grades 1 to the right
	//    lastElevations[j]= lastElevations[j-1];
	//}
	for (let j = nMps - 1; j > 0; j--) { // shift right
		lastMps[j] = lastMps[j - 1];
	}
	lastMps[0] = mps; // save current grade
	// logger(5,"mps " + mps + "  smooth " + smoothMps);
	//grade= smoothGradient;
	return smoothMps;

}

function drawElevation(hoverText) {
	const data = [];
	let min = 10;
	let max = 0;
	let distance = 0;
	for (var i = 0; i < gpxArray.length; i++) {
		//printGPX(i);
		//logger(5,"ele "+gpxArray[i].ele);
		distance = gpxArray[i].distance;
		data[i] = {
			x: distance / 1609.344,
			y: gpxArray[i].ele * 3.28084
		} // meters to feet

		if (gpxArray[i].ele > max) {
			max = gpxArray[i].ele;
		}
		//if (gpxArray[i].ele<min){min=gpxArray[i].ele;}
		//logger(5,"ele "+gpxArray[i].ele+ " distance "+distance);
	}
	var chart = new CanvasJS.Chart("chartContainer", {
		animationEnabled: true,
		theme: "light2",
        
		/*
	title:{
		text: "Elevation Profile"
	},
    */
		/*
            axisY:{
         minimum: min,
         maximum: 50
     },
     */
		axisY: {
			valueFormatString: " ", // remove labels

		},
         toolTipContent: "Value in 2025: {y} <br>Category: {label}",
		data: [{
			type: "line",
			indexLabelFontSize: 16,
			dataPoints: data
		}]
	});
    logger(3,"hoverText "+hoverText);
    chart.options.data[0].toolTipContent = hoverText;  
	chart.render();

}

function smoothElevation(ele, i) {


	let smoothEle = ele;
	if (i >= nElevations) { // average last 5 grades
		let tElevation = 0;
		for (let j = 0; j < nElevations; j++) {
			tElevation += lastElevations[j];
			// logger(5,"last ele "+j+" " +lastElevations[j]);
		}
		smoothEle = tElevation / nElevations;
		// logger(5,"tele " + tElevation + "  smooth " + smoothEle);
	}
	//for (let j=1; j<nElevations; j++) { // shift grades 1 to the right
	//    lastElevations[j]= lastElevations[j-1];
	//}
	for (let j = nElevations - 1; j > 0; j--) { // shift right
		lastElevations[j] = lastElevations[j - 1];
	}
	lastElevations[0] = ele; // save current elevation
	//logger(5,"ele " + ele + "  smooth " + smoothEle);
	//grade= smoothGradient;

	return smoothEle;

}

function smoothGradient(grade, i) {


	let smoothGrade = grade;
	if (i >= nGrades) { // average last 5 grades
		let tGrade = 0;
		for (let j = 0; j < nGrades; j++) {
			tGrade += lastGrades[j];
			// logger(5,"last ele "+j+" " +lastElevations[j]);
		}
		smoothGrade = tGrade / nGrades;
		// logger(5,"tele " + tElevation + "  smooth " + smoothEle);
	}
	//for (let j=1; j<nElevations; j++) { // shift grades 1 to the right
	//    lastElevations[j]= lastElevations[j-1];
	//}
	for (let j = nGrades - 1; j > 0; j--) { // shift right
		lastGrades[j] = lastGrades[j - 1];
	}
	lastGrades[0] = grade; // save current elevation
	//logger(5,"ele " + ele + "  smooth " + smoothEle);
	//grade= smoothGradient;

	return smoothGrade;

}
/* Least Squares 
Step 1: For each (x,y) point calculate x2 and xy

Step 2: Sum all x, y, x2 and xy, which gives us Σx, Σy, Σx2 and Σxy (Σ means "sum up")

Step 3: Calculate Slope m:

m =  (N * Σ(xy) − Σx Σy) / (N * Σ(x2) − (Σx)2)
 

(where N is the number of points)

Step 4: Calculate Intercept b:

b =  (Σy − m Σx) / N
 

Step 5: Assemble the equation of a line

y = mx + b

*/
function smoothElevationLSQ(ele, i) {


	let smoothEle = ele;
	let xsum = 0;
	let ysum = 0;
	let x2sum = 0;
	let xysum = 0;
	if (i >= nElevations) { // average last 5 grades
		let tElevation = 0;
		for (let j = 0; j < nElevations; j++) {
			tElevation += lastElevations[j];
			let x = j + 1;
			let y = lastElevations[j]
			xsum += x;
			ysum += y;
			xysum += x * y;
			x2sum += x * x;
		}
		//smoothEle=tElevation/ nElevations;
		let m = (nElevations * xysum - xsum * ysum) / (nElevations * x2sum - xsum * 2);
		let b = (ysum - m * xsum) / nElevations;
		let x = nElevations;
		smoothEle = m * x + b;
	}

	for (let j = nElevations - 1; j > 0; j--) { // shift right
		lastElevations[j] = lastElevations[j - 1];
	}
	lastElevations[0] = ele; // save current elevation


	return smoothEle;

}
/**
 * Calculates total elevation gain (meters of climbing) from a GPX file
 * @param {string} gpxString - The raw GPX file content as string
 * @returns {Object} { totalClimb: number, totalDescent: number, elevationPoints: number }
 */
function calculateClimbingFromGPX(gpxString) {
	const parser = new DOMParser();
	const doc = parser.parseFromString(gpxString, "text/xml");

	// Get all <trkpt> elements
	const trkpts = doc.getElementsByTagName("trkpt");
	if (trkpts.length < 2) {
		return {
			totalClimb: 0,
			totalDescent: 0,
			elevationPoints: 0
		};
	}

	let elevations = [];

	// Extract elevation values
	for (let pt of trkpts) {
		const ele = pt.getElementsByTagName("ele")[0];
		if (ele && ele.textContent) {
			const elevation = parseFloat(ele.textContent);
			if (!isNaN(elevation)) {
				elevations.push(elevation);
			}
		}
	}

	if (elevations.length < 2) {
		return {
			totalClimb: 0,
			totalDescent: 0,
			elevationPoints: elevations.length
		};
	}

	let totalClimb = 0;
	let totalDescent = 0;
	let lastValidElevation = elevations[0];

	// Simple positive differences only (ignores noise going down-up-down)
	for (let i = 1; i < elevations.length; i++) {
		const current = elevations[i];

		// Skip clearly invalid points
		if (Math.abs(current - lastValidElevation) > 200) {
			continue; // probably GPS glitch
		}

		const diff = current - lastValidElevation;

		if (diff > 0) {
			totalClimb += diff;
		} else if (diff < 0) {
			totalDescent -= diff; // make positive
		}

		lastValidElevation = current;
	}

	return {
		totalClimb: Math.round(totalClimb * 10) / 10, // 0.1 m precision
		totalDescent: Math.round(totalDescent * 10) / 10,
		elevationPoints: elevations.length,
		avgClimbPerPoint: elevations.length > 1 ?
			Math.round(totalClimb / (elevations.length - 1) * 100) / 100 : 0
	};
}

/**
 * Calculates total elevation gain (meters of climbing) from a GPX file
 * @param {string} gpxString - The raw GPX file content as string
 * @returns {Object} { totalClimb: number, totalDescent: number, elevationPoints: number }
 */
export function calculateClimbingFromGPX2(gpxString) {
	const parser = new DOMParser();
	const doc = parser.parseFromString(gpxString, "text/xml");

	// Get all <trkpt> elements
	const trkpts = doc.getElementsByTagName("trkpt");
	if (trkpts.length < 2) {
		return {
			totalClimb: 0,
			totalDescent: 0,
			points: 0
		};
	}

	let points = [];
    let elevation=0;
    let latitude=0;
    let longitude=0;
      

	// Extract elevation values
	for (let pt of trkpts) {
		const ele = (pt.getElementsByTagName("ele")[0]).textContent;
        //const lat = pt.getElementsByTagName("lat")[0];
        //const lon = pt.getElementsByTagName("lon")[0];
        var lat = pt.getAttribute("lat");
		var lon = pt.getAttribute("lon");
        /*
		if (ele && ele.textContent) {
			 elevation = parseFloat(ele.textContent);
			
		}
        if (lat && lat.textContent) {
			 latitude = parseFloat(lat.textContent);
			
		}
        if (lon && lon.textContent) {
			 longitude = parseFloat(lon.textContent);
			
		}
        */
        let point = { lat: lat, lon: lon, ele: ele };
        points.push(point);
	}
    return points;
	
}

// ────────────────────────────────────────────────
//          More robust version with smoothing
// ────────────────────────────────────────────────

/**
 * More realistic climbing calculation with small noise suppression
 */
function calculateRealisticClimbingFromGPX(gpxString, minClimbThreshold = 1.5) {
	const parser = new DOMParser();
	const doc = parser.parseFromString(gpxString, "text/xml");

	const points = Array.from(doc.getElementsByTagName("trkpt"))
		.map(pt => {
			const ele = pt.getElementsByTagName("ele")[0];
			return ele ? parseFloat(ele.textContent) : null;
		})
		.filter(e => e !== null && !isNaN(e));

	if (points.length < 3) {
		return {
			totalClimb: 0,
			totalDescent: 0
		};
	}

	let climb = 0;
	let descent = 0;

	// Use a simple 3-point smoothing to reduce GPS noise
	for (let i = 1; i < points.length - 1; i++) {
		const prev = points[i - 1];
		const curr = points[i];
		const next = points[i + 1];

		const smoothed = (prev + curr + next) / 3;
		const diff = smoothed - points[i - 1];

		if (diff > minClimbThreshold) {
			climb += diff;
		} else if (diff < -minClimbThreshold) {
			descent -= diff;
		}
	}

	// Add last segment without smoothing
	const lastDiff = points[points.length - 1] - points[points.length - 2];
	if (lastDiff > minClimbThreshold) {
		climb += lastDiff;
	} else if (lastDiff < -minClimbThreshold) {
		descent -= lastDiff;
	}
	logger(5,"totalClimb " + climb);
	return {

		totalClimb: Math.round(climb * 10) / 10,
		totalDescent: Math.round(descent * 10) / 10,
		pointsUsed: points.length
	};
}

// ────────────────────────────────────────────────
//                   Usage example
// ────────────────────────────────────────────────

/*
async function example() {
    const response = await fetch("my-ride.gpx");
    const gpxText = await response.text();

    const result = calculateRealisticClimbingFromGPX(gpxText);
    logger(5,`Elevation gain: ${result.totalClimb} m`);
    logger(5,`Elevation loss: ${result.totalDescent} m`);
}
*/
// Helper: approximate horizontal distance (meters) between two lat/lon points
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2)**2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Main classification function
export function classifyRouteFromGPXPoints(points) {
  // points = array of {lat, lon, ele}  (elevation in meters)

  if (points.length < 3) return { category: "unknown", details: {} };

  let totalDistance = 0;
  let ascent = 0;
  let descent = 0;
  let netElevation = points[points.length-1].ele - points[0].ele;
 
  let gradeChanges = 0;          // count direction reversals
  let lastGradeSign = 0;
  let flatDistance = 0;
  let uphillDistance = 0;
  let downhillDistance = 0;
  let rollingDistance = 0;

  const MIN_GRADE_FLAT = 1.5;    // %
  const MIN_CLIMB_LENGTH = 200;  // meters — ignore micro-bumps

  let currentSegmentLength = 0;
  let currentSegmentGain = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i-1];
    const curr = points[i];

    const dist = haversineDistance(prev.lat, prev.lon, curr.lat, curr.lon);
    if (dist < 1) continue; // skip duplicate / tiny steps

    totalDistance += dist;

    const deltaEle = curr.ele - prev.ele;
    const grade = (deltaEle / dist) * 100; // %

    // Accumulate ascent / descent (simple method — can smooth later)
    if (deltaEle > 0) ascent += deltaEle;
    else if (deltaEle < 0) descent -= deltaEle; // make positive

    // Grade sign change detection for rolling hills
    const gradeSign = grade > MIN_GRADE_FLAT ? 1 : grade < -MIN_GRADE_FLAT ? -1 : 0;
    if (gradeSign !== lastGradeSign && lastGradeSign !== 0) {
      gradeChanges++;
    }
    lastGradeSign = gradeSign;

    // Rough per-segment classification (can be improved with smoothing)
    if (Math.abs(grade) <= MIN_GRADE_FLAT) {
      flatDistance += dist;
    } else if (grade > MIN_GRADE_FLAT) {
      uphillDistance += dist;
    } else {
      downhillDistance += dist;
    }
  }

  // Heuristics to decide overall category
  const absNet = Math.abs(netElevation);
  const rollingThreshold = totalDistance * 0.08; // e.g. 8% of route has elevation swings

  let category = "Flat";

  if (ascent > 400 || absNet > 300) {
    if (ascent > descent * 1.8 && uphillDistance > downhillDistance * 1.5) {
      category = "Uphill";
    } else if (descent > ascent * 1.8 && downhillDistance > uphillDistance * 1.5) {
      category = "Downhill";
    }
  }


  // Rolling hills: significant both ascent & descent + frequent reversals
  if (ascent > 150 && descent > 150 && 
      Math.abs(ascent - descent) < rollingThreshold && 
      gradeChanges > 8) {
    category = "Rolling Hills";
  }

  // Override if almost no elevation change
  if (ascent + descent < 80 || totalDistance > 5000 && ascent + descent < 150) {
    category = "Flat";
  }
    let uphillPercent= Math.round((uphillDistance / totalDistance) * 100);
    let  downhillPercent= Math.round((downhillDistance / totalDistance) * 100);
    let  flatPercent= Math.round((flatDistance / totalDistance) * 100);
    if (uphillPercent >= 50 && downhillPercent < 20) {
         category = "Uphill";
        }
      
if (bMetric) {
    logger(5,"bUseMetric true "+bMetric);
  return {
    category,
    details: {
      totalDistance: Math.round(totalDistance / 1000 * 10) / 10 + " km",
      ascent: Math.round(ascent) + " m",
      descent: Math.round(descent) + " m",
      netElevation: Math.round(netElevation) + " m",
      uphillPercent: uphillPercent,
      downhillPercent: downhillPercent,
      flatPercent: flatPercent,
      reversalCount: gradeChanges
    }
  };
    } else {
    return {
    category,
    details: {
      totalDistance: ((Math.round(totalDistance / 1000 * 10) / 10) * km2miles).toFixed(1) + " mi",
      ascent: (Math.round(ascent)*m2feet).toFixed(0) + " ft",
      descent: (Math.round(descent)*m2feet).toFixed(0) + " ft",
      netElevation: (Math.round(netElevation)*m2feet).toFixed(0) + " ft",
      uphillPercent: uphillPercent,
      downhillPercent: downhillPercent,
      flatPercent: flatPercent,
      reversalCount: gradeChanges
    }
  };
    }
}
