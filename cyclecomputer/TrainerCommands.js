import {logger} from './cyclecomputer.js';
export class TrainerCommands {
    constructor(trainerControl) {
        this.trainerControl = trainerControl;
    }

    async requestControl() {
        const data = new Uint8Array([0]);
        await this.trainerControl.sendCommand(data);
    }
     async reset() {
        const data = new Uint8Array([1]);
        await this.trainerControl.sendCommand(data);
    }

    async start() {
        const data = new Uint8Array([7]);
        await this.trainerControl.sendCommand(data);
    }

    async stop() {
        const data = new Uint8Array([8, 1]);
        await this.trainerControl.sendCommand(data);
    }

    async setSpeed(value) {
        const buffer = new ArrayBuffer(3); // 1 Byte für uint8 + 2 Bytes für uint16
        const view = new DataView(buffer);

       
        const uint8Value = 2; 
        const uint16Value = value * 100; 
        view.setUint8(0, uint8Value);
        view.setUint16(1, uint16Value, true); // true für Little Endian
        await this.trainerControl.sendCommand(buffer);
    }
    
async getSupportedResistanceRange() {
  // Call this from a user action, such as a button click.
    /*
  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [0x1826] }],
  });

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(0x1826);
  const characteristic = await service.getCharacteristic(0x2ad6);
  */
  const value = await this.trainerControl.supportedResistanceRangeCharacteristic.readValue();

  if (value.byteLength !== 6) {
    throw new Error(`Expected 6 bytes; received ${value.byteLength}`);
  }

  return {
    min: value.getInt16(0, true) / 10,
    max: value.getInt16(2, true) / 10,
    increment: value.getUint16(4, true) / 10,
  };
}
/*
getResistanceRange()
  .then(range => console.log(range))
  .catch(error => console.error("Could not read resistance range:", error));
*/

   
    
async  sendSimulation(gradePercent, windSpeedMps, coefficientRR, coefficientWR) {
    //console.log("TrainerCommands:sendSimulation grade="+ gradient);
    /*
    if (!this.trainerControl.smartTrainerConnected) {
        alert("Connect a trainer or power meter")
        return
    }
    */
    const opCode = 0x11;
    const length = 7;
    /*
   
        const windSpeed      = spec.encodeField('windSpeed', args.windSpeed);
        const grade          = spec.encodeField('grade', args.grade);
        const crr            = spec.encodeField('crr', args.crr);
        const windResistance = spec.encodeField('windResistance', args.windResistance);
           // 2 m/s -> 7.20 km/h, 4 -> 14.4, 6 -> 21.6, 8 -> 28.8, 10 -> 36
    const definitions = {
        windSpeed:      {resolution: 0.001,  unit: 'mps',  size: 2, min: -35.56, max: 35.56,  default: 0.1}, // 2,
        grade:          {resolution: 0.01,   unit: '%',    size: 2, min: -40,    max: 40,     default: 0},
        crr:            {resolution: 0.0001, unit: '',     size: 1, min: 0,      max: 0.0254, default: 0.004},
        windResistance: {resolution: 0.01,   unit: 'kg/m', size: 1, min: 0,      max: 1.86,   default: 0.51},
    };
 */

logger(7,"TrainerCommands:sendSimulation Grade "+ gradePercent + ",WS " + windSpeedMps +  ",CRR " + coefficientRR + ", WR "  + coefficientWR);

    //let windSpeed = 0
    //let gradient=0
    //let coefficientRR = 0.005
    //let coefficientWR = 0.50
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    
    // FTMS scaling:
  // Wind speed: SINT16, 0.001 m/s
  // Grade:      SINT16, 0.01 percent
  // Crr:        UINT8,  0.0001
  // Cw:         UINT8,  0.01
  const wind = Math.round(windSpeedMps * 1000);
  const grade = Math.round(gradePercent * 100);
  const rollingResistance = Math.round(coefficientRR * 10000);
  const windResistance = Math.round(coefficientWR * 100);
  view.setUint8(0, 0x11);
  view.setInt16(1, wind, true);                  // little-endian
  view.setInt16(3, grade, true);                 // little-endian
  view.setUint8(5, rollingResistance);
  view.setUint8(6, windResistance);

    /*
    view.setUint8(0, opCode);
    view.setInt16(1, (windSpeedMps * 1000.0), true);
    view.setInt16(3, (gradePercent * 100.0), true);
    view.setUint8(5, (coefficientRR * 10000.0), true)
    view.setUint8(6, (coefficientWR * 100.0), true);
*/
    
    //console.log(view)
    const opCode2 = view.getUint8(0);
    const windSpeed2 = view.getInt16(1, true);
    const grade2 = view.getInt16(3, true);
    const crr = view.getUint8(5, true);
    const wr = view.getUint8(6, true);
    logger(7,"TrainerCommands:sendSimulation "+ opCode2 + "," + windSpeed2 + "," + grade2 + "," + crr + "," + wr);    //let result = await writeWithRetry(view);
    //     console.log('send Command',result);

    //cpCharacteristic = await ftmsService.getCharacteristic(0x2ad9)
    
    try {
 
        
       await this.trainerControl.sendCommand(view); ;
    } catch (error) {
        console.error('TrainerCommands:send Command', error);
    }



}

async sendTargetPower(power) {
      const opCode = 0x05;
    const length = 3;
/*
    const definitions = {
        power: {resolution: 1, unit: 'W', size: 2, min: 0, max: 65534, default: 0},
    };
    */

     const view = new DataView(new ArrayBuffer(length));

        view.setUint8( 0, opCode, true);
        view.setUint16(1, power,  true);

        logger(7,`TrainerCommands: sendTargetPower: powerTarget: ${power}`);
    try {
       
        
       await this.trainerControl.sendCommand(view); ;
    } catch (error) {
        console.error('TrainerCommands:send Command', error);
    }
    }
async  setInclination(incpct) {
    logger(7,"TrainerCommands:setInclination "+incpct);
   
    const buffer = new ArrayBuffer(3);
    const view = new DataView(buffer);
    view.setUint8(0, 0x3);
    view.setInt16(1, (incpct * 10), true);
    try {
        
       await this.trainerControl.sendCommand(view); ;
    } catch (error) {
        console.error('TrainerCommands:setInclination', error);
    }
}
async  setResistance(inc) {
    logger(7,"TrainerCommands:setResistance "+inc);
   
    const buffer = new ArrayBuffer(3);
    const view = new DataView(buffer);
    view.setUint8(0, 0x4);
    view.setUint8(1, (inc * 10), true);
    try {
        
       await this.trainerControl.sendCommand(view); ;
    } catch (error) {
        console.error('TrainerCommands:setResistance', error);
    }
}
}
