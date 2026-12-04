#!/usr/bin/env node
// ATmega328P backend. Exposes MCU execution and pin/serial I/O to model modules.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const emulatorRequire = createRequire(path.resolve(__dirname, '../../emulator/package.json'));
const avr = emulatorRequire('avr8js');
const { createModelRuntime } = require('../../models/runtime.cjs');
const { attachUsartAdapter } = require('./adapters/usart_adapter.cjs');
const { attachTwiAdapter } = require('./adapters/twi_adapter.cjs');
const { attachSpiAdapter } = require('./adapters/spi_adapter.cjs');
const { attachTimer1Capture } = require('./adapters/timer1_capture.cjs');
const { createPeripheralEvent, validatePeripheralEvent } = require('../../models/interfaces/peripheral_event.cjs');

function readFlash(hexPath) {
  const flash = new Uint8Array(32768);
  let base = 0;
  for (const line of fs.readFileSync(hexPath, 'utf8').trim().split(/\r?\n/)) {
    if (!/^:(?:[0-9a-f]{2})+$/i.test(line)) throw Error('Invalid Intel HEX record');
    const b = Buffer.from(line.slice(1), 'hex');
    if (b.length !== b[0] + 5 || b.reduce((a, x) => a + x, 0) % 256) throw Error('HEX checksum/length failure');
    const address = (b[1] << 8) | b[2];
    if (b[3] === 0) {
      if (base + address + b[0] > flash.length) throw Error('HEX exceeds ATmega328P flash');
      flash.set(b.subarray(4, 4 + b[0]), base + address);
    } else if (b[3] === 4) base = ((b[4] << 8) | b[5]) * 65536;
    else if (b[3] === 1) break;
    else throw Error(`Unsupported HEX record type ${b[3]}`);
  }
  return flash;
}

function createMachine(flash, clockHz, uart, models, recordEvent, nowMs, nowUs, buses) {
  const cpu = new avr.CPU(new Uint16Array(flash.buffer));
  const ports = {
    B: new avr.AVRIOPort(cpu, avr.portBConfig),
    C: new avr.AVRIOPort(cpu, avr.portCConfig),
    D: new avr.AVRIOPort(cpu, avr.portDConfig),
  };
  new avr.AVRTimer(cpu, avr.timer0Config);
  const timer1 = new avr.AVRTimer(cpu, avr.timer1Config);
  attachTimer1Capture(cpu, timer1, ports.B);
  new avr.AVRTimer(cpu, avr.timer2Config);
  const usart = new avr.AVRUSART(cpu, avr.usart0Config, clockHz);
  const uartAdapter = attachUsartAdapter(cpu, usart, clockHz, uart, nowMs, nowUs, recordEvent, buses.uart, models);
  const twi = attachTwiAdapter(avr, cpu, clockHz, models, recordEvent, nowUs, buses.i2c);
  const spi = attachSpiAdapter(avr, cpu, clockHz, models, recordEvent, nowUs, buses.spi);
  return { cpu, ports, usart, uartAdapter, twi, spi };
}

function main(requestPath = process.argv[2]) {
  const request = JSON.parse(fs.readFileSync(requestPath, 'utf8'));
  const manifest = request.manifest;
  if (manifest.target.fqbn !== 'arduino:avr:uno') throw Error('Only ATmega328P / Arduino Uno instruction set is supported');
  const clockHz = manifest.target.clock_hz || 16000000;
  if (!Number.isInteger(clockHz) || clockHz < 1000000 || clockHz > 20000000) throw Error('target.clock_hz must be an integer from 1000000 to 20000000');
  const hexPath = request.firmware_elf.replace(/\.elf$/, '.hex');
  const flash = readFlash(hexPath);
  const uart = { text: '', bytes: [], tx: [], rx_injected: [], rx_received: [], rx_dropped: [], rx_events: [] };
  const busEvents = [];
  const gpioEvents = [];
  const events = [];
  const timedEvents = [];
  let timedEventSequence = 0;
  let simCycles = 0;
  let machineCycleOffset = 0;
  const nowMs = () => (machineCycleOffset + cpu.cycles) * 1000 / clockHz;
  const nowUs = () => Math.floor((machineCycleOffset + cpu.cycles) * 1000000 / clockHz);
  let cpu;
  let machine;
  const signals = Object.fromEntries(manifest.signals.map(s => [s.name, s]));
  const buses = Object.fromEntries(['uart', 'i2c', 'spi'].map(protocol => [protocol,
    manifest.buses?.find(bus => bus.protocol === protocol)?.name || `${protocol}0`]));
  function recordEvent(event) {
    if (!validatePeripheralEvent(event)) throw Error('Backend generated an invalid peripheral event');
    events.push(event);
    if (event.interface === 'gpio') gpioEvents.push(event);
    else busEvents.push(event);
    if (event.kind === 'pin' && modelRuntime) modelRuntime.dispatchPeripheralEvent(event);
  }
  const pin = s => s.pin < 8 ? [ports.D, s.pin] : s.pin < 14 ? [ports.B, s.pin - 8] : [ports.C, s.pin - 14];
  function physicalPinHigh(port, bit, state = port.pinState(bit)) {
    if (state === avr.PinState.High) return true;
    if (state === avr.PinState.Low) return false;
    return !!(port.pinValue & (1 << bit));
  }
  function signalState(name) {
    const signal = signals[name];
    if (!signal) throw Error(`Unknown signal ${name}`);
    const [port, bit] = pin(signal);
    const state = port.pinState(bit);
    const driven = state === avr.PinState.High || state === avr.PinState.Low;
    const physicalHigh = physicalPinHigh(port, bit, state);
    return { active: driven && (signal.active_low ? !physicalHigh : physicalHigh), driven, physical_high: physicalHigh };
  }
  function recordPinEvent(signal, operation, physicalHigh, active, actor) {
    recordEvent(createPeripheralEvent({ timeUs: nowUs(), source: 'atmega328p-avr8js', actor, kind: 'pin', interfaceName: 'gpio', operation,
      endpoint: { signal: signal.name, pin: signal.pin }, data: { physical_high: physicalHigh, active } }));
  }
  function scheduleAt(timeNs, callback) {
    if (!Number.isFinite(timeNs) || timeNs < 0 || typeof callback !== 'function') throw Error('Invalid scheduled peripheral event');
    timedEvents.push({ timeNs: Math.floor(timeNs), sequence: timedEventSequence++, callback });
    timedEvents.sort((a, b) => a.timeNs - b.timeNs || a.sequence - b.sequence);
  }
  function runTimedEvents(nowNs) {
    while (timedEvents.length && timedEvents[0].timeNs <= nowNs) timedEvents.shift().callback();
  }
  let modelRuntime;
  modelRuntime = createModelRuntime(manifest.device_models || [], {
    signalState,
    scheduleAt,
    injectUart(bytes) { machine.uartAdapter.inject(bytes); },
    uartReceiveEnabled() { return !!machine?.usart?.rxEnable; },
    driveSignal(name, active) {
      const signal = signals[name];
      if (!signal || signal.role !== 'gpio_input') throw Error(`Model action requires gpio_input signal ${name}`);
      const [port, bit] = pin(signal);
      port.setPin(bit, signal.active_low ? !active : active);
      recordPinEvent(signal, 'drive', signal.active_low ? !active : active, active, 'peripheral-model');
    },
    drivePhysicalSignal(name, physicalHigh) {
      const signal = signals[name];
      if (!signal || signal.role !== 'gpio_input') throw Error(`Peripheral model requires gpio_input signal ${name}`);
      const [port, bit] = pin(signal);
      port.setPin(bit, !!physicalHigh);
      recordPinEvent(signal, 'drive', !!physicalHigh, signal.active_low ? !physicalHigh : !!physicalHigh, 'peripheral-model');
    },
  });
  machine = createMachine(flash, clockHz, uart, modelRuntime, recordEvent, nowMs, nowUs, buses);
  ({ cpu } = machine);
  let ports = machine.ports;
  for (const s of manifest.signals.filter(s => s.role === 'gpio_input')) {
    const [port, bit] = pin(s);
    if (!['up', 'none'].includes(s.pull || 'none')) throw Error(`Unsupported pull configuration for ${s.name}`);
    port.setPin(bit, s.initial_state ?? s.pull === 'up');
  }
  const observations = [];
  const watchedPinStates = new Map();
  const watchedPinSignals = modelRuntime.watchedPinSignals();
  function sampleWatchedPins() {
    for (const name of watchedPinSignals) {
      const signal = signals[name];
      if (!signal) throw Error(`1-Wire model refers to unknown signal ${name}`);
      const [port, bit] = pin(signal);
      const state = port.pinState(bit);
      const high = physicalPinHigh(port, bit, state);
      if (watchedPinStates.get(name) === high) continue;
      watchedPinStates.set(name, high);
      const event = createPeripheralEvent({ timeUs: nowUs(), source: 'atmega328p-avr8js', actor: 'mcu', kind: 'pin',
        interfaceName: 'gpio', operation: 'change', endpoint: { signal: name, pin: signal.pin },
        data: { physical_high: high, active: signal.active_low ? !high : high } });
      recordEvent(event);
    }
  }
  sampleWatchedPins();
  function attachGpioTrace(currentPorts) {
    for (const signal of manifest.signals.filter(item => item.role === 'gpio_output')) {
      const [port, bit] = pin(signal);
      port.addListener((value, oldValue) => {
        const mask = 1 << bit;
        if ((value & mask) === (oldValue & mask)) return;
        recordPinEvent(signal, 'change', !!(value & mask), signal.active_low ? !(value & mask) : !!(value & mask), 'mcu');
      });
    }
  }
  attachGpioTrace(ports);
  let resetHeld = false;

  function advanceTo(timeMs) {
    const targetCycles = Math.floor(timeMs * clockHz / 1000);
    while (simCycles < targetCycles) {
      if (resetHeld) { simCycles = targetCycles; break; }
      runTimedEvents(Math.floor(simCycles * 1000000000 / clockHz));
      avr.avrInstruction(cpu);
      cpu.tick();
      simCycles = machineCycleOffset + cpu.cycles;
      runTimedEvents(Math.floor(simCycles * 1000000000 / clockHz));
      sampleWatchedPins();
    }
  }

  let previousTime = 0;
  for (const step of request.scenario.stimuli) {
    if (!Number.isFinite(step.time_ms) || step.time_ms < previousTime || step.time_ms > 10000) throw Error('Scenario time must be ordered and within 10 seconds');
    advanceTo(step.time_ms);
    previousTime = step.time_ms;
    const [name, property] = step.target.split('.');

    if (step.action === 'do' && name === 'reset' && ['press', 'release'].includes(property)) {
      if (manifest.reset_button !== 'mcu_reset') throw Error('Manifest does not declare a reset button');
      if (property === 'press') {
        resetHeld = true;
        machineCycleOffset = simCycles;
        machine = createMachine(flash, clockHz, uart, modelRuntime, recordEvent, nowMs, nowUs, buses);
        ({ cpu, ports } = machine);
        attachGpioTrace(ports);
      } else {
        resetHeld = false;
      }
      continue;
    }

    if (step.action === 'do' && signals[name]?.role === 'gpio_input' && ['down', 'up'].includes(property)) {
      const signal = signals[name];
      const [port, bit] = pin(signal);
      const pressed = property === 'down';
      port.setPin(bit, signal.active_low ? !pressed : pressed);
      recordPinEvent(signal, 'drive', signal.active_low ? !pressed : pressed, pressed, 'scenario');
      continue;
    }

    if (step.action === 'do' && name === 'serial' && property === 'rx') {
      machine.uartAdapter.inject(step.value ?? '');
      continue;
    }

    if (step.action === 'do' && modelRuntime.has(name)) {
      modelRuntime.apply(name, property);
      continue;
    }

    if (step.action !== 'assert') throw Error(`Unsupported action ${step.action}`);
    let actual, valid = true, driven, source, metadata, reason;
    if (name === 'serial' && ['text', 'contains'].includes(property)) {
      actual = uart.text;
      source = 'usart_tx_capture';
      metadata = { baud: uart.baud || null, bytes: [...uart.bytes] };
    } else if (name === 'serial' && ['rx', 'rx_received'].includes(property)) {
      actual = [...uart.rx_received];
      source = 'usart_rx_adapter';
      metadata = { injected_bytes: [...uart.rx_injected], dropped: [...uart.rx_dropped] };
    } else if (modelRuntime.has(name)) {
      source = 'peripheral_model';
      try { ({ actual } = modelRuntime.observe(name, property)); }
      catch (error) { actual = null; valid = false; reason = error.message; }
    } else if (['gpio_output', 'gpio_input'].includes(signals[name]?.role) && property === 'value') {
      const signal = signals[name];
      const [port, bit] = pin(signal);
      const physicalState = port.pinState(bit);
      const driven = physicalState === avr.PinState.High || physicalState === avr.PinState.Low;
      const physicalHigh = physicalPinHigh(port, bit, physicalState);
      actual = signal.active_low ? !physicalHigh : physicalHigh;
      valid = signal.role === 'gpio_input' ? true : driven;
      source = signal.role === 'gpio_input' ? 'gpio_net' : 'mcu_gpio';
    } else {
      actual = null;
      valid = false;
      source = 'unsupported_target';
      reason = `Backend does not expose ${step.target}`;
    }
    observations.push({ stimulus_index: request.scenario.stimuli.indexOf(step), time_ms: step.time_ms,
      target: step.target, actual, valid, ...(driven === undefined ? {} : { driven }), source,
      ...(reason ? { reason } : {}), ...(metadata ? { metadata } : {}) });
  }

  if (!observations.length) throw Error('Scenario must include supported assertions');
  const deviceNotes = modelRuntime.notes();
  console.log(JSON.stringify({
    backend: 'local-avr8js', emulator_version: emulatorRequire('avr8js/package.json').version,
    mcu: 'ATmega328P', clock_hz: clockHz, time_origin: 'MCU reset', cycles: simCycles,
    report_type: 'raw_observations', event_schema_version: 1, events, observations,
    serial: { baud: uart.baud || null, text: uart.text, bytes: uart.bytes, rx_injected: uart.rx_injected,
      rx_received: uart.rx_received, rx_dropped: uart.rx_dropped, rx_events: uart.rx_events, tx: uart.tx },
    bus_events: busEvents,
    gpio_events: gpioEvents,
    device_model_notes: deviceNotes,
    logs: [`Loaded ${hexPath}`],
  }));
}
if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
module.exports = { main };
