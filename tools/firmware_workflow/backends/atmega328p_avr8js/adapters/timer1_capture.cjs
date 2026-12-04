// ATmega328P ICP1 (PB0) adapter for avr8js 0.21.0. The MCU backend owns this
// adapter; avr8js and the peripheral models remain unchanged.
const CAPTURE = {address: 0x14, flagRegister: 0x36, flagMask: 0x20,
  enableRegister: 0x6f, enableMask: 0x20};
const ICES1 = 0x40;
const ICNC1 = 0x80;
const ACIC = 0x04;

function attachTimer1Capture(cpu, timer, portB) {
  const cfg = timer.config;
  const oldMask = cpu.writeHooks[cfg.TIMSK];
  cpu.writeHooks[cfg.TIMSK] = (...args) => {
    const result = oldMask(...args);
    cpu.updateInterruptEnable(CAPTURE, args[0]);
    return result;
  };
  const oldFlags = cpu.writeHooks[cfg.TIFR];
  cpu.writeHooks[cfg.TIFR] = (...args) => {
    const priorCapture = cpu.data[cfg.TIFR] & CAPTURE.flagMask;
    const result = oldFlags(...args);
    cpu.data[cfg.TIFR] = (cpu.data[cfg.TIFR] & ~CAPTURE.flagMask) | priorCapture;
    cpu.clearInterruptByFlag(CAPTURE, args[0]);
    return result;
  };
  let previous = !!(cpu.data[portB.portConfig.PIN] & 1);
  let pending = null;
  const originalUpdate = portB.updatePinRegister.bind(portB);
  portB.updatePinRegister = (...args) => {
    const result = originalUpdate(...args);
    const high = !!(cpu.data[portB.portConfig.PIN] & 1);
    if (high === previous) return result;
    previous = high;
    if (pending) cpu.clearClockEvent(pending);
    pending = null;
    const capture = () => {
      pending = null;
      if (!!(cpu.data[portB.portConfig.PIN] & 1) !== high) return;
      // ACSR.ACIC routes the analog comparator instead of PB0. That source is
      // not implemented in this backend; do not synthesize a PB0 capture.
      if (cpu.data[0x50] & ACIC) return;
      if (!!(cpu.data[cfg.TCCRB] & ICES1) !== high) return;
      // ICR1 serves as TOP in modes 8, 10, 12 and 14; input capture is not
      // available in these modes on the ATmega328P.
      const mode = (cpu.data[cfg.TCCRA] & 3) | ((cpu.data[cfg.TCCRB] >> 1) & 12);
      if ([8, 10, 12, 14].includes(mode)) return;
      timer.count(false);
      const ticks = timer.tcnt;
      cpu.data[cfg.ICR] = ticks & 0xff;
      cpu.data[cfg.ICR + 1] = (ticks >> 8) & 0xff;
      timer.icr = ticks;
      cpu.setInterruptFlag(CAPTURE);
    };
    if (cpu.data[cfg.TCCRB] & ICNC1) {
      pending = capture;
      cpu.addClockEvent(capture, 4);
    } else capture();
    return result;
  };
}
module.exports = { attachTimer1Capture };
