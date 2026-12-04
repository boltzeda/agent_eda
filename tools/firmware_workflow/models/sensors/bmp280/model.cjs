const { createBoschPressureSensor } = require('../bosch_pressure_sensor_core.cjs');

module.exports = function createBmp280(config) {
  return createBoschPressureSensor(config, { type: 'bmp280', chipId: 0x58, hasHumidity: false });
};
