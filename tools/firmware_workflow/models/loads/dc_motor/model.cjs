module.exports = function createMotor(config, context) {
  if (typeof config.driver !== 'string' || !Number.isInteger(config.channel)) throw Error(`Motor ${config.name} needs driver and channel`);
  return {
    type: config.type, component: config.component, note: config.note,
    read(property) {
      if (property !== 'energized') throw Error(`Motor load does not expose ${property}`);
      return context.modelValue(config.driver, `channel_${config.channel}_sinking`);
    },
  };
};
