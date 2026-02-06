import { Server } from 'node-osc';
import { username, password, ipAddresses } from './tapo-setup.js';
import TapoBulb from './tapo-bulb.js';

const oscReciveHost = '192.168.1.10';
const oscRecivePort = 4000;
const bulbs = [];

(async function main() {
  await setupBulbs();
  // await printBulbInfo();

  startOscServer();

  await bulbs[0].setIntensity(100);
  await bulbs[0].setColor('#fffffe');
})();

/*****************************************************************************************
 * OSC Server
 */
function startOscServer() {
  const oscServer = new Server(oscRecivePort, oscReciveHost, () => console.log(`receiving OSC messages at '${oscReciveHost}:${oscRecivePort}'\n`));

  oscServer.on('message', (message) => {
    const target = message[0];

    switch (target) {
      case '/tapo-intensity': {
        const bulbIndex = message[1];
        const intensity = message[2];
        const bulb = bulbs[bulbIndex];

        if (bulb) {
          bulb.setIntensity(intensity);
        }

        break;
      }

      case '/tapo-color': {
        const bulbIndex = message[1];
        const color = message[2];
        const bulb = bulbs[bulbIndex];

        if (bulb) {
          bulb.setColor(color);
        }

        break;
      }

      default: {
        console.log(`received unknown OSC message: ${target}`);
        break;
      }
    }
  });
}

/*****************************************************************************************
 * TAPO bulb control
 */
async function setupBulbs() {
  const promises = [];

  console.log('setting up bulbs');

  for (let i = 0; i < ipAddresses.length; i++) {
    const ipAddr = ipAddresses[i];
    const bulb = new TapoBulb(i, ipAddr, console.warn);

    const promise = bulb.login(username, password)
      .then(() => {
        console.log(`  ...connected to device ${i} (${ipAddr})`)
        bulbs[i] = bulb;
      })
      .catch((error) => {
        console.log(` ...cannot connect to device ${i} (${ipAddr}) - ${error}`)
        bulbs[i] = null;
      });

    promises.push(promise);
  }

  return Promise.all(promises);
}

async function printBulbInfo() {
  for (let bulb of bulbs) {
    const info = await bulb.getInfo();
    console.log(info);
  }
}

function resetBulbs() {
  for (let bulb of bulbs) {
    bulb.setIntensity(0);
  }
}
