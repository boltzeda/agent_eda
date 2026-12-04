const { createBoschPressureSensor } = require('../bosch_pressure_sensor_core.cjs');

module.exports = function createBme280(config) {
  return createBoschPressureSensor(config, { type: 'bme280', chipId: 0x60, hasHumidity: true });
};
