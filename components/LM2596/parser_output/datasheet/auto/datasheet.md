# LM2596 SIMPLE SWITCHER<sup>®</sup> Power Converter 150-kHz 3-A Step-Down Voltage Regulator

## 1 Features

• New product available:

LMR51430 4.5 to 36-V, 3-A, 500-kHz and 1.1- MHz synchronous converter

• For faster time to market:

TLVM13630 3 to 36-V, 3-A, 200-kHz to 2.2-MHz power module

• 3.3-V, 5-V, 12-V, and adjustable output versions

• Adjustable version output voltage range: 1.2-V to 37-V ±4% maximum over line and load conditions

• Available in TO-220 and TO-263 packages

• 3-A output load current

• Input voltage range up to 40 V

• Requires only four external components

• Excellent line and load regulation specifications

• 150-kHz fixed-frequency internal oscillator

• TTL shutdown capability

• Low power standby mode, I<sub>Q</sub>, typically 80 μA

• High efficiency

• Uses readily available standard inductors

• Thermal shutdown and current-limit protection

• Create a custom design using the LM2596 with the WEBENCH® Power Designer

## 2 Applications

• Appliances

• Grid infrastructure

## 3 Description

The LM2596 series of regulators are monolithic integrated circuits that provide all the active functions for a step-down (buck) switching regulator, capable of driving a 3-A load with excellent line and load regulation. These devices are available in fixed output voltages of 3.3 V, 5 V, 12 V, and an adjustable output version.

Requiring a minimum number of external components, these regulators are simple to use and include internal frequency compensation, and a fixedfrequency oscillator.

The LM2596 series operates at a switching frequency of 150 kHz, thus allowing smaller sized filter components than what can be required with lower frequency switching regulators. Available in a standard 5-pin TO-220 package with several different lead bend options, and a 5-pin TO-263 surface mount package.

• EPOS

Package Information
<table><tr><td rowspan=1 colspan=1>PART NUMBER</td><td rowspan=1 colspan=1>PACKAGE(1)</td><td rowspan=1 colspan=1>BODY SIZE (NOM)</td></tr><tr><td rowspan=2 colspan=1>LM2596</td><td rowspan=1 colspan=1>NDH (TO-220, 5)</td><td rowspan=1 colspan=1>14.986 mm × 10.16 mm</td></tr><tr><td rowspan=1 colspan=1>KTT (TO-263, 5)</td><td rowspan=1 colspan=1>10.10 mm × 8.89 mm</td></tr></table>

(1) For all available packages, see the orderable addendum at the end of the data sheet.

• Home theater

![](images/959bc03bc5da1473a72b32e6e4b68e160b329f878b7b9175822f757771615366.jpg)  
(Fixed Output Voltage Versions)

Typical Application

## Table of Contents

1 Features. 8 Detailed Description. 11   
2 Applications. 8.1 Overview. 11   
3 Description. 8.2 Functional Block Diagram. 11   
4 Revision History.. 2 8.3 Feature Description.. 11   
5 Description (continued) 3 8.4 Device Functional Modes. 14   
6 Pin Configuration and Functions. .4 9 Application and Implementation. 16   
7 Specifications. 5 9.1 Application Information. 16   
7.1 Absolute Maximum Ratings. 5 9.2 Typical Applications. 23   
7.2 ESD Ratings. 5 9.3 Power Supply Recommendations. .31   
7.3 Operating Conditions. 5 9.4 Layout.. 31   
7.4 Thermal Information. .5 10 Device and Documentation Support. .35   
7.5 Electrical Characteristics – 3.3-V Version. . 6 10.1 Device Support. 35   
7.6 Electrical Characteristics – 5-V Version. 6 10.2 Receiving Notification of Documentation Updates..35   
7.7 Electrical Characteristics – 12-V Version. . 6 10.3 Support Resources. 35   
7.8 Electrical Characteristics – Adjustable Voltage 10.4 Trademarks. .35   
Version. 6 10.5 Electrostatic Discharge Caution. .35   
7.9 Electrical Characteristics – All Output Voltage 10.6 Glossary. .35   
Versions. .7 11 Mechanical, Packaging, and Orderable   
7.10 Typical Characteristics. 8 Information. . 36

## 4 Revision History

NOTE: Page numbers for previous revisions may differ from page numbers in the current version.

Changes from Revision F (April 2021) to Revision G (March 2023) Page   
Added link to LMR51430 and TLVM13630 product folders in the Features   
Updated trademark information.. 18   
Changes from Revision E (February 2020) to Revision F (April 2021) Page   
Removed reference to device comparison table.   
Updated the numbering format for tables, figures, and cross-references throughout the document.   
Changes from Revision D (May 2016) to Revision E (February 2020) Page   
Added link to the LMR33630 product folder in the Section 1   
Updated Section 3 to include the LMR33630 product page, device comparison table, and WEBENCH link ....   
Changed the package from 7 pins to 5 pins   
Changes from Revision C (April 2013) to Revision D (February 2016) Page   
Added ESD Ratings table, Feature Description section, Device Functional Modes, Application and   
Implementation section, Power Supply Recommendations section, Layout section, Device and   
Documentation Support section, and Mechanical, Packaging, and Orderable Information section.   
Removed all references to design software Switchers Made Simple   
Changes from Revision B (April 2013) to Revision C (April 2013) Page   
Changed layout of National Semiconductor Data Sheet to TI format. 11

## 5 Description (continued)

A standard series of inductors are available from several different manufacturers optimized for use with the LM2596 series. This feature greatly simplifies the design of switch-mode power supplies.

Other features include a ±4% tolerance on output voltage under specified input voltage and output load conditions, and ±15% on the oscillator frequency. External shutdown is included, featuring typically 80 μA standby current. Self-protection features include a two stage frequency reducing current limit for the output switch and an overtemperature shutdown for complete protection under fault conditions.

## 6 Pin Configuration and Functions

![](images/82285a3dfac06a180d6faae621ba949f69553ff2583aaa2f9619fd7911d4633d.jpg)  
Figure 6-1. 5-Pin TO-220 NDH Package Top View

![](images/65886ad0ae650fbdb5dbb16c7e6cf7fe9ade75343c6db13955db8816290220ae.jpg)  
Figure 6-2. 5-Pin TO-263 KTT Package Top View

Table 6-1. Pin Functions
<table><tr><td rowspan=1 colspan=2>PIN</td><td rowspan=2 colspan=1>I/0</td><td rowspan=2 colspan=1>DESCRIPTION</td></tr><tr><td rowspan=1 colspan=1>NO.</td><td rowspan=1 colspan=1>NAME</td></tr><tr><td rowspan=1 colspan=1>1</td><td rowspan=1 colspan=1> $V _ { \sf I N }$ </td><td rowspan=1 colspan=1>1</td><td rowspan=1 colspan=1>This is the positive input supply for the IC switching regulator. A suitable input bypasscapacitor must be present at this pin to minimize voltage transients and to supply theswitching currents required by the regulator.</td></tr><tr><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>Output</td><td rowspan=1 colspan=1>0</td><td rowspan=1 colspan=1>Internal switch. The voltage at this pin switches between approximately $( + \mathsf { V } _ { | \mathsf { N } } - \mathsf { V } _ { \mathsf { S A T } } )$ andapproximately -0.5 V, with a duty cycle of $\mathsf { V o u r } / \mathsf { V } _ { \mathsf { I N } } .$ To minimize coupling to sensitivecircuitry, the PCB copper area connected to this pin must be kept to a minimum.</td></tr><tr><td rowspan=1 colspan=1>3</td><td rowspan=1 colspan=1>Ground</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>Circuit ground</td></tr><tr><td rowspan=1 colspan=1>4</td><td rowspan=1 colspan=1>Feedback</td><td rowspan=1 colspan=1>1</td><td rowspan=1 colspan=1>Senses the regulated output voltage to complete the feedback loop.</td></tr><tr><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>ON/OFF</td><td rowspan=1 colspan=1>一</td><td rowspan=1 colspan=1>Allows the switching regulator circuit to be shut down using logic signals thus droppingthe total input supply current to approximately 80 μA. Pulling this pin below a thresholdvoltage of approximately 1.3 V turns the regulator on, and pulling this pin above 1.3 V (upto a maximum of 25 V) shuts the regulator down. If this shutdown feature is not required,the ON/OFF pin can be wired to the ground pin or it can be left open. In either case, theregulator will be in the ON condition.</td></tr></table>

## 7 Specifications

## 7.1 Absolute Maximum Ratings

over operating free-air temperature range (unless otherwise noted)<sup>(1)</sup> <sup>(2)</sup>

<table><tr><td rowspan=1 colspan=3></td><td rowspan=1 colspan=2>MIN        MAX</td><td rowspan=1 colspan=1>UNIT</td></tr><tr><td rowspan=1 colspan=3>Maximum supply voltage (VıN)</td><td rowspan=1 colspan=2>45</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>SD/SS pin input voltage(3)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>6</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>Delay pin voltage(3)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>1.5</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>Flag pin voltage</td><td rowspan=1 colspan=1>-0.3</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>Feedback pin voltage</td><td rowspan=1 colspan=1>-0.3</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>Output voltage to ground, steady-state</td><td rowspan=1 colspan=2>-1</td><td rowspan=1 colspan=1>V</td></tr><tr><td rowspan=1 colspan=3>Power dissipation</td><td rowspan=1 colspan=2>Internally limited</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=3 colspan=1>Lead temperature</td><td rowspan=2 colspan=1>KTW package</td><td rowspan=1 colspan=1>Vapor phase (60 s)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>215</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1>Infrared (10 s)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>245</td><td rowspan=2 colspan=1>℃</td></tr><tr><td rowspan=1 colspan=2>NDZ package, soldering (10 s)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>260</td></tr><tr><td rowspan=1 colspan=3>Maximum junction temperature</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>150</td><td rowspan=1 colspan=1>℃</td></tr><tr><td rowspan=1 colspan=3>Storage temperature, Tstg</td><td rowspan=1 colspan=1>-65</td><td rowspan=1 colspan=1>150</td><td rowspan=1 colspan=1>℃</td></tr></table>

(1) Stresses beyond those listed under Absolute Maximum Ratings may cause permanent damage to the device. These are stress ratings only, which do not imply functional operation of the device at these or any other conditions beyond those indicated under Recommended Operating Conditions. Exposure to absolute-maximum-rated conditions for extended periods may affect device reliability.

(2) If Military/Aerospace specified devices are required, please contact the Texas Instruments Sales Office/ Distributors for availability and specifications.

(3) Voltage internally clamped. If clamp voltage is exceeded, limit current to a maximum of 1 mA.

## 7.2 ESD Ratings

<table><tr><td colspan="2"></td><td>VALUE</td><td></td><td>UNIT</td></tr><tr><td>V(ESD)</td><td>Electrostatic discharge</td><td>Human-body model (HBM), per ANSI/ESDA/JEDEC JS-001(1)</td><td>±2000</td><td>V</td></tr></table>

(1) JEDEC document JEP155 states that 500-V HBM allows safe manufacturing with a standard ESD control process.

## 7.3 Operating Conditions

<table><tr><td></td><td>MIN</td><td>MAX</td><td>UNIT</td></tr><tr><td>Supply voltage</td><td>4.5</td><td>40</td><td>V</td></tr><tr><td>Temperature</td><td>-40</td><td>125</td><td>℃</td></tr></table>

## 7.4 Thermal Information

<table><tr><td rowspan=3 colspan=2>THERMAL METRIC(1)</td><td rowspan=1 colspan=2>LM2596</td><td rowspan=3 colspan=1>UNIT</td></tr><tr><td rowspan=1 colspan=1>KTW (TO-263)</td><td rowspan=1 colspan=1>NDZ (TO-220)</td></tr><tr><td rowspan=1 colspan=1>5 PINS</td><td rowspan=1 colspan=1>5 PINS</td></tr><tr><td rowspan=4 colspan=1>RθJA         Junction-to-ambient thermal resistance(2) (3)</td><td rowspan=1 colspan=1>See(4)</td><td rowspan=1 colspan=1>一</td><td rowspan=1 colspan=1>50</td><td rowspan=4 colspan=1>℃/W</td></tr><tr><td rowspan=1 colspan=1>See(5)</td><td rowspan=1 colspan=1>50</td><td rowspan=1 colspan=1>一</td></tr><tr><td rowspan=1 colspan=1>See(6)</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>一</td></tr><tr><td rowspan=1 colspan=1>See(7)</td><td rowspan=1 colspan=1>20</td><td rowspan=1 colspan=1>一</td></tr><tr><td rowspan=1 colspan=2>RθJC(top)      Junction-to-case (top) thermal resistance</td><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>℃/W</td></tr></table>

(1) For more information about traditional and new thermal metrics, see the Semiconductor and IC Package Thermal Metrics application report.

(2) The package thermal impedance is calculated in accordance to JESD 51-7.

(3) Thermal Resistances were simulated on a 4-layer, JEDEC board.

(4) Junction to ambient thermal resistance (no external heat sink) for the package mounted TO-220 package mounted vertically, with the leads soldered to a printed circuit board with (1 oz.) copper area of approximately 1 in<sup>2</sup>.

(5) Junction to ambient thermal resistance with the TO-263 package tab soldered to a single sided printed circuit board with 0.5 in<sup>2</sup> of 1-oz copper area.

(6) Junction to ambient thermal resistance with the TO-263 package tab soldered to a single sided printed circuit board with 2.5 in<sup>2</sup> of 1-oz copper area.

(7) Junction to ambient thermal resistance with the TO-263 package tab soldered to a double sided printed circuit board with 3 in<sup>2</sup> of 1-oz copper area on the LM2596S side of the board, and approximately $1 6 \mathrm { i n } ^ { 2 }$ of copper on the other side of the PCB.

## 7.5 Electrical Characteristics – 3.3-V Version

Specifications are for ${ \sf T } _ { \sf J } = 2 5 ^ { \circ } { \sf C }$ (unless otherwise noted)
<table><tr><td>PARAMETER</td><td colspan="2">TEST CONDITIONS</td><td>MIN(1)</td><td>TYP(2)</td><td>MAX(1)</td><td>UNIT</td></tr><tr><td colspan="3">SYSTEM PARAMETERS(3)(see Figure 9-13 for test circuit)</td><td></td><td></td><td></td><td></td></tr><tr><td rowspan="2"> $\mathsf { V } _ { \mathsf { O U T } }$  Output voltage</td><td> $4 . 7 5 \vee \le \vee _ { | \mathbb { N } } \le 4 0 \vee ,$ </td><td> $\mathsf { \Pi } \mathsf { T } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C }$ </td><td>3.168</td><td>3.3</td><td>3.432</td><td rowspan="2">V</td></tr><tr><td> $0 . 2 \mathsf { A } \leq \mathsf { I } _ { \mathsf { L O A D } } \leq 3 \mathsf { A }$ </td><td> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td>3.135</td><td></td><td>3.465</td></tr><tr><td>n Efficiency</td><td></td><td> $\mathsf { \Pi } \mathsf { V } _ { 1 \mathsf { N } } = 1 2 \mathsf { V } , \mathsf { I } _ { \mathsf { L O A D } } = 3 \mathsf { A }$ </td><td></td><td></td><td>73%</td><td></td></tr></table>

(1) All room temperature limits are 100% production tested. All limits at temperature extremes are specified via correlation using standard Statistical Quality Control (SQC) methods. All limits are used to calculate Average Outgoing Quality Level (AOQL).  
(2) Typical numbers are at $\boldsymbol { 2 5 ^ { \circ } \mathrm { C } }$ and represent the most likely norm.

(3) External components such as the catch diode, inductor, input and output capacitors can affect switching regulator system performance. When the LM2596 is used as shown in Figure 9-13, system performance is shown in the test conditions column.

## 7.6 Electrical Characteristics – 5-V Version

Specifications are for ${ \bar { \mathsf { T } } } _ { \mathsf { J } } = 2 5 ^ { \circ } { \mathsf { C } }$ (unless otherwise noted)
<table><tr><td>PARAMETER</td><td colspan="2">TEST CONDITIONS</td><td> ${ \mathsf { M I N } } ^ { ( 1 ) }$ </td><td> ${ \mathsf { T Y P } } ^ { ( 2 ) }$ </td><td>MAX(1)</td><td>UNIT</td></tr><tr><td rowspan="2">SYSTEM PARAMETERS (3) (see Figure 9-13 for test circuit)</td><td colspan="2"> $\vert \mathsf { T } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C }$ </td><td></td><td></td><td></td><td rowspan="2"></td></tr><tr><td colspan="2"> $7 \mathrm { V } \leq \mathrm { V } _ { \| \mathrm { N } } \leq 4 0 \mathrm { V } ,$ </td><td>4.8</td><td>5</td><td>5.2</td></tr><tr><td>VoUT Output voltage</td><td> $0 . 2 \mathsf { A } \leq \mathsf { I } _ { \mathsf { L O A D } } \leq 3 \mathsf { A }$ </td><td> $\lvert - 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td>4.75</td><td></td><td>5.25</td><td>V</td></tr><tr><td>n Efficiency</td><td></td><td colspan="2"> $\mathsf { \backslash V } _ { 1 N } = 1 2 \mathsf { V } , \mathsf { I } _ { \mathsf { L O A D } } = 3 \mathsf { A }$ </td><td></td><td>80%</td><td></td></tr></table>

(1) All room temperature limits are 100% production tested. All limits at temperature extremes are specified via correlation using standard Statistical Quality Control (SQC) methods. All limits are used to calculate Average Outgoing Quality Level (AOQL).  
(2) Typical numbers are at 25°C and represent the most likely norm.

(3) External components such as the catch diode, inductor, input and output capacitors can affect switching regulator system performance. When the LM2596 is used as shown in Figure 9-13, system performance is shown in the test conditions column.

## 7.7 Electrical Characteristics – 12-V Version

Specifications are for ${ \sf T } _ { \sf J } = 2 5 ^ { \circ } { \sf C }$ (unless otherwise noted)
<table><tr><td colspan="2">PARAMETER</td><td colspan="2">TEST CONDITIONS</td><td>MIN(1)</td><td>TYP(2)</td><td>MAX(1)</td><td>UNIT</td></tr><tr><td colspan="3">SYSTEM PARAMETERS(3)(see Figure 9-13 for test circuit)</td><td></td><td></td><td></td><td></td><td></td></tr><tr><td rowspan="2"> $\mathsf { V } _ { \mathsf { O U T } }$ </td><td rowspan="2">Output voltage</td><td> $1 5 \vee \le \vee _ { 1 \ N } \le 4 0 \vee ,$ </td><td> ${ \bar { \mathsf { T } } } _ { \mathsf { J } } = 2 5 ^ { \circ } { \mathsf { C } }$ </td><td>11.52</td><td>12</td><td>12.48</td><td rowspan="2">V</td></tr><tr><td> $0 . 2 \mathsf { A } \leq \mathsf { I } _ { \mathsf { L O A D } } \leq 3 \mathsf { A }$ </td><td> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td>11.4</td><td></td><td>12.6</td></tr><tr><td>n</td><td>Efficiency</td><td> $\mathsf { V } _ { | \mathsf { N } } = 2 5 \mathsf { V } , \mathsf { I } _ { \mathsf { L O A D } } = 3 \mathsf { A }$ </td><td></td><td></td><td>90%</td><td></td><td></td></tr></table>

(1) All room temperature limits are 100% production tested. All limits at temperature extremes are specified via correlation using standard Statistical Quality Control (SQC) methods. All limits are used to calculate Average Outgoing Quality Level (AOQL).  
(2) Typical numbers are at 25°C and represent the most likely norm.

(3) External components such as the catch diode, inductor, input and output capacitors can affect switching regulator system performance. When the LM2596 is used as shown in Figure 9-13, system performance is shown in the test conditions column.

## 7.8 Electrical Characteristics – Adjustable Voltage Version

Specifications are for ${ \bar { \mathsf { T } } } _ { \mathsf { J } } = 2 5 ^ { \circ } { \mathsf { C } }$ (unless otherwise noted)
<table><tr><td rowspan=1 colspan=1>PARAMETER</td><td rowspan=1 colspan=2>TEST CONDITIONS</td><td rowspan=1 colspan=1>MIN(1)    TYP(2)    MAX(1)</td><td rowspan=1 colspan=1>UNIT</td></tr><tr><td rowspan=1 colspan=3>SYSTEM PARAMETERS(3)(see Figure 9-13 for test circuit)</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=3 colspan=1> $V _ { F B }$     Feedback voltage</td><td rowspan=1 colspan=2> $4 . 5 V \leq V _ { \vert \mathsf { N } } \leq 4 0 \vee , 0 . 2 \mathsf { A } \leq \mathsf { I } _ { \mathsf { L O A D } } \leq 3 \mathsf { A }$ </td><td rowspan=1 colspan=1>1.23</td><td rowspan=3 colspan=1>V</td></tr><tr><td rowspan=2 colspan=1>Vouτ programmed for 3 V(see Figure 9-13 for test circuit)</td><td rowspan=1 colspan=1> ${ \sf T } _ { \sf J } = 2 5 ^ { \circ } { \sf C }$ </td><td rowspan=1 colspan=1>1.193                 1.267</td></tr><tr><td rowspan=1 colspan=1>−40°℃ ≤ Tj ≤ 125°℃</td><td rowspan=1 colspan=1>1.18                 1.28</td></tr><tr><td rowspan=1 colspan=1>n     Efficiency</td><td rowspan=1 colspan=2> $\mathsf { V } _ { \mathsf { I N } } = 1 2 \mathsf { V } , \mathsf { V } _ { \mathsf { O U T } } = 3 \mathsf { V } , \mathsf { I } _ { \mathsf { L O A D } } = 3 \mathsf { A }$ </td><td rowspan=1 colspan=1>73%</td><td rowspan=1 colspan=1></td></tr></table>

(1) All room temperature limits are 100% production tested. All limits at temperature extremes are specified via correlation using standard Statistical Quality Control (SQC) methods. All limits are used to calculate Average Outgoing Quality Level (AOQL). (2) Typical numbers are at 25°C and represent the most likely norm.

(3) External components such as the catch diode, inductor, input and output capacitors can affect switching regulator system performance. When the LM2596 is used as shown in Figure 9-13, system performance is shown in the test conditions column.

## 7.9 Electrical Characteristics – All Output Voltage Versions

Specifications are for $\mathsf { T } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C } , \mathsf { I } _ { \mathsf { L O A D } } = 5 0 0 \mathsf { m A }$ $\mathsf { V } _ { \mathsf { I N } } = 1 2$ V for the $3 . 3 \mathrm { - } \mathsf { V } , 5 \mathrm { - } \mathsf { V } ,$ and adjustable version, and $V _ { | \mathsf { N } } = 2 4 \ V$ for the 12-V version (unless otherwise noted).
<table><tr><td rowspan=1 colspan=2>PARAMETER</td><td rowspan=1 colspan=2>TEST CONDITIONS</td><td rowspan=1 colspan=1> $\mathsf { M I N } ^ { ( 1 ) }$ </td><td rowspan=1 colspan=1> ${ \boldsymbol { \mathsf { T Y P } } } ^ { ( 2 ) }$ </td><td rowspan=1 colspan=1>MAX(1)</td><td rowspan=1 colspan=1>UNIT</td></tr><tr><td rowspan=1 colspan=8>DEVICE PARAMETERS</td></tr><tr><td rowspan=2 colspan=2> $\mathsf { I } _ { \mathsf { b } }$      Feedback bias current</td><td rowspan=2 colspan=1>Adjustable version only $V _ { \mathsf { F B } } = 1 . 3 \mathsf { V }$ </td><td rowspan=1 colspan=1> ${ \bar { \mathsf { T } } } _ { \mathsf { J } } = 2 5 ^ { \circ } { \mathsf { C } }$ </td><td rowspan=1 colspan=3>10       50</td><td rowspan=2 colspan=1>nA</td></tr><tr><td rowspan=1 colspan=1> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>100</td></tr><tr><td rowspan=2 colspan=2> $\mathsf { f } _ { 0 }$     Oscillator frequency(3)</td><td rowspan=1 colspan=2> ${ \overline { { \mathsf { T } } } } _ { \mathsf { J } } = 2 5 ^ { \circ } { \mathsf { C } }$ </td><td rowspan=1 colspan=3>127      150      173</td><td rowspan=2 colspan=1>kHz</td></tr><tr><td rowspan=1 colspan=2> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>110                 173</td></tr><tr><td rowspan=2 colspan=2> $\mathsf { V } _ { \mathsf { S A T } }$   Saturation voltage(4) (5)</td><td rowspan=2 colspan=1> $\mathsf { I } _ { \mathsf { O U T } } = 3 \mathsf { A }$ </td><td rowspan=1 colspan=1> $\mathsf { \Pi } \overline { { \mathsf { T } } } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>1.16      1.4</td><td rowspan=2 colspan=1>V</td></tr><tr><td rowspan=1 colspan=1> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>1.5</td></tr><tr><td rowspan=2 colspan=1>DC</td><td rowspan=1 colspan=1>Max duty cycle $( \mathsf { O N } ) ^ { ( 5 ) }$ </td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=3>100%</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1>Min duty cycle $\mathsf { ( O F F ) } ^ { ( 6 ) }$ </td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=3>0%</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=2 colspan=2>ICL   Current limit(4) (5)</td><td rowspan=2 colspan=1>Peak current</td><td rowspan=1 colspan=1> $\sqrt { \mathsf { T } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C } }$ </td><td rowspan=1 colspan=2>3.6      4.5</td><td rowspan=1 colspan=1>6.9</td><td rowspan=2 colspan=1>A</td></tr><tr><td rowspan=1 colspan=1> $\lvert - 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=2>3.4</td><td rowspan=1 colspan=1>7.5</td></tr><tr><td rowspan=2 colspan=1>IL</td><td rowspan=2 colspan=1>Output leakage current(4)(6)</td><td rowspan=1 colspan=2> $\mathsf { O u t p u t } = 0 \vee , \vee _ { \mathsf { I N } } = 4 0 \vee$ </td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>50</td><td rowspan=1 colspan=1>μA</td></tr><tr><td rowspan=1 colspan=2>Output = −1 V</td><td rowspan=1 colspan=2>2</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>mA</td></tr><tr><td rowspan=1 colspan=1>IQ</td><td rowspan=1 colspan=1>Operating quiescentcurrent(6)</td><td rowspan=1 colspan=2> ${ \tt S e e } ^ { ( 6 ) }$ </td><td rowspan=1 colspan=3>5       10</td><td rowspan=1 colspan=1>mA</td></tr><tr><td rowspan=2 colspan=2>Current standbyISTBY quiescent</td><td rowspan=2 colspan=1>ON/OFF $\mathsf { p i n } = 5 \mathsf { V } ( { \mathsf { O F F } } ) ^ { ( 7 ) }$ </td><td rowspan=1 colspan=1> ${ \sf T } _ { \sf J } = 2 5 ^ { \circ } { \sf C }$ </td><td rowspan=1 colspan=3>80      200</td><td rowspan=1 colspan=1>μA</td></tr><tr><td rowspan=1 colspan=1> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>250</td><td rowspan=1 colspan=1> $\mu \mathsf { A }$ </td></tr><tr><td rowspan=1 colspan=2>SHUTDOWN/SOFT-START CONTROL (s</td><td rowspan=1 colspan=2>ee Figure 9-13 for test circuit)</td><td rowspan=1 colspan=3></td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=2 colspan=1> $\mathsf { V } _ { \mathsf { H } }$ </td><td rowspan=4 colspan=1>ON/OFF pin logic inputthreshold voltage</td><td rowspan=2 colspan=1>Low (regulator ON)</td><td rowspan=1 colspan=1> $\mathsf { \Pi } \overline { { \mathsf { I } _ { \mathsf { J } } } } = 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>1.3</td><td rowspan=2 colspan=1>V</td></tr><tr><td rowspan=1 colspan=1> $- 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>0.6</td></tr><tr><td rowspan=2 colspan=1> $\mathsf { V } _ { \mathbb { L } }$ </td><td rowspan=2 colspan=1>High (regulator OFF)</td><td rowspan=1 colspan=1> $\mathsf { \Pi } \mp \mathsf { T } _ { \mathsf { J } } = 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>1.3</td><td rowspan=2 colspan=1>V</td></tr><tr><td rowspan=1 colspan=1> $\lvert - 4 0 ^ { \circ } \mathsf { C } \le \mathsf { T } _ { \mathsf { J } } \le 1 2 5 ^ { \circ } \mathsf { C }$ </td><td rowspan=1 colspan=3>2</td></tr><tr><td rowspan=1 colspan=1>|H</td><td rowspan=2 colspan=1>ON/OFF pin input current</td><td rowspan=1 colspan=2> $V _ { \sf L O G I C } = 2 . 5 V$ (regulator OFF)</td><td rowspan=1 colspan=3>5       15</td><td rowspan=1 colspan=1> $\mu \mathsf { A }$ </td></tr><tr><td rowspan=1 colspan=1> $| | _ { \mathsf { L } }$ </td><td rowspan=1 colspan=2> $\mathsf { V } _ { \mathsf { L O G I C } } = 0 . 5 \mathsf { V }$ (regulator ON)</td><td rowspan=1 colspan=3>0.02        5</td><td rowspan=1 colspan=1> $\mu \mathsf { A }$ </td></tr></table>

(1) All room temperature limits are 100% production tested. All limits at temperature extremes are specified via correlation using standard Statistical Quality Control (SQC) methods. All limits are used to calculate Average Outgoing Quality Level (AOQL).  
(2) Typical numbers are at 25°C and represent the most likely norm.  
(3) The switching frequency is reduced when the second stage current limit is activated. The amount of reduction is determined by the severity of current overload.  
(4) No diode, inductor, or capacitor connected to output pin.  
(5) Feedback pin removed from output and connected to 0 V to force the output transistor switch ON.  
(6) Feedback pin removed from output and connected to 12 V for the 3.3-V, 5-V, and the adjustable versions, and 15 V for the 12-V version, to force the output transistor switch OFF.  
(7) $\mathsf { V } _ { | \mathsf { N } } = 4 0 \mathsf { V } .$  
version, to force the output transistor switch OFF.

JUNCTION TEMPERATURE (°C)

## 7.10 Typical Characteristics

## See Figure 9-13 for test circuit

![](images/7e14e21c45ec841c4b580afe18a435fd758f0df18e71188a2273020d6f1a7f95.jpg)  
JUNCTION TEMPERATURE (°C)

Figure 7-1. Normalized Output Voltage  
![](images/d22b472f56cc51559687607e94c04454b9a0a1a8d4a2fd0732be356066ef6a16.jpg)  
INPUT VOLTAGE (V)

Figure 7-3. Efficiency  
![](images/8fd7ed09ebb57d33cc90fc7040e32ce8c91173ae6ea58c2ab157dff531d8c1c5.jpg)  
JUNCTION TEMPERATURE (°C)  
Figure 7-5. Switch Current Limit

![](images/ce02aef3990aaf48da48698cf11fa1e7c93a4eaba41d457acfcaa522a313678b.jpg)

Figure 7-2. Line Regulation  
![](images/67021963b4f90ba82f31fffeb056bbe5c959088f0f5f5068bb619425a63fbad4.jpg)  
SWITCH CURRENT (A)

Figure 7-4. Switch Saturation Voltage  
![](images/ce99b4b3a2f1a6ac86e27d925caee5ef9cb907e886a503cb3260dbe9c7678870.jpg)  
Figure 7-6. Dropout Voltage

JUNCTION TEMPERATURE (°C)

SUPPLY VOLTAGE (V)  
![](images/4c7a672a4167ba0b8e0215c0f9f42fa65613dacaa656fadf8556e9f6cb5c1479.jpg)  
$\mathsf { J U N C T } | 0 \mathsf { N } \mathsf { \ T E M P E R A T U R E }$ (°C)

Figure 7-7. Operating Quiescent Current  
![](images/1b3648b984972194eb273814c5eaf3a7194113550cf40155cec169c69f78fce0.jpg)  
JUNCTION TEMPERATURE (°C)

Figure 7-9. Minimum Operating Supply Voltage  
![](images/dafc2df7e6f50cc45c71bf06b98b0717b70ab08242a0ca26fdf5378e8cf5f765.jpg)  
Figure 7-11. ON/OFF Pin Current (Sinking)

![](images/35fa67c86f0e3ed9efaeb44927ea43588bac0a49ea05c28281cfb1849ae874b7.jpg)

Figure 7-8. Shutdown Quiescent Current  
![](images/a3c75d686df89d608469c0223f0c84e4b85f85913f7f6a1c3bbfab534c3d2080.jpg)

Figure 7-10. ON/OFF Threshold Voltage  
![](images/d5b96593935dcf14404c5ff51f9ebf17d6be34235a8aa24636a389641d56cde0.jpg)  
JUNCTION TEMPERATURE (°C)

Figure 7-12. Switching Frequency

![](images/5782cd84ee7ff1eb5d07be97536441f882c111abca27335abf62d95036e3b30d.jpg)  
Figure 7-13. Feedback Pin Bias Current

## 8 Detailed Description

## 8.1 Overview

The LM2596 SIMPLE SWITCHER® power converter regulator is an easy-to-use, nonsynchronous, step-down DC-DC converter with a wide input voltage range up to 40 V. The regulator is capable of delivering up to 3-A DC load current with excellent line and load regulation. These devices are available in fixed output voltages of 3.3-V, 5-V, 12-V, and an adjustable output version. The family requires few external components, and the pin arrangement was designed for simple, optimum PCB layout.

## 8.2 Functional Block Diagram

![](images/b911a31d83bd0d08f76d0d1bc69eb83bd76e192d6cd59f6eac630bb278427015.jpg)

## 8.3 Feature Description

## 8.3.1 Delayed Start-Up

The circuit in Figure 8-1 uses the ON/OFF pin to provide a time delay between the time the input voltage is applied and the time the output voltage comes up (only the circuitry pertaining to the delayed start-up is shown). As the input voltage rises, the charging of capacitor C1 pulls the ON/OFF pin high, keeping the regulator OFF. After the input voltage reaches its final value and the capacitor stops charging, resistor ${ \sf R } _ { 2 }$ pulls the ON/OFF pin low, thus allowing the circuit to start switching. Resistor $\mathsf { R } _ { 1 }$ is included to limit the maximum voltage applied to the ON/OFF pin (maximum of 25 V), reduces power supply noise sensitivity, and also limits the capacitor C1 discharge current. When high input ripple voltage exists, avoid long delay time, because this ripple can be coupled into the ON/OFF pin and cause problems.

This delayed start-up feature is useful in situations where the input power source is limited in the amount of current it can deliver. It allows the input voltage to rise to a higher voltage before the regulator starts operating. Buck regulators require less input current at higher input voltages.

![](images/80616b6d5dc1ef2eb302b6880639e32d2fd106a5b70522237f3088748b8b4ee7.jpg)  
Figure 8-1. Delayed Start-Up

## 8.3.2 Undervoltage Lockout

Some applications require the regulator to remain off until the input voltage reaches a predetermined voltage. Figure 8-2 shows an undervoltage lockout feature applied to a buck regulator, while Figure 8-3 and Figure 8-4 apply the same feature to an inverting circuit. The circuit in Figure 8-3 features a constant threshold voltage for turnon and turnoff (Zener voltage plus approximately one volt). If hysteresis is required, the circuit in Figure 8-4 has a turnon voltage which is different than the turnoff voltage. The amount of hysteresis is approximately equa to the value of the output voltage. If Zener voltages greater than 25 V are used, an additional 47-kΩ resistor is required from the ON/OFF pin to the ground pin to stay within the 25 V maximum limit of the ON/OFF pin.

![](images/16f69089f993da00571396372c1bd196ec28e06f2273af1437ae7d53df64207a.jpg)  
Figure 8-2. Undervoltage Lockout for Buck Regulator

## 8.3.3 Inverting Regulator

The circuit in Figure 8-5 converts a positive input voltage to a negative output voltage with a common ground. The circuit operates by bootstrapping the ground pin of the regulator to the negative output voltage, then grounding the feedback pin, the regulator senses the inverted output voltage and regulates it.

![](images/993836f7bbe9bfe4bc9c027aed59ab3f59be874e00f9fe3dca680195ae298824.jpg)  
This circuit has an ON/OFF threshold of approximately 13 V.

Figure 8-3. Undervoltage Lockout for Inverting Regulator

This example uses the LM2596-5.0 to generate a −5-V output, but other output voltages are possible by selecting other output voltage versions, including the adjustable version. Because this regulator topology can produce an output voltage that is either greater than or less than the input voltage, the maximum output current greatly depends on both the input and output voltage. Figure 8-6 provides a guide as to the amount of output load current possible for the different input and output voltage conditions.

The maximum voltage appearing across the regulator is the absolute sum of the input and output voltage, and this must be limited to a maximum of 40 V. For example, when converting +20 V to −12 V, the regulator can see 32 V between the input pin and ground pin. The LM2596 has a maximum input voltage spec of 40 V.

Additional diodes are required in this regulator configuration. Diode D1 is used to isolate input voltage ripple or noise from coupling through the $C _ { \mathsf { I N } }$ capacitor to the output, under light or no load conditions. Also, this diode isolation changes the topology to closely resemble a buck configuration, thus providing good closed-loop stability. TI recommends using a Schottky diode for low input voltages, (because of its lower voltage drop) but for higher input voltages, a fast recovery diode can be used.

Without diode D3, when the input voltage is first applied, the charging current of $C _ { \mathsf { I N } }$ can pull the output positive by several volts for a short period of time. Adding D3 prevents the output from going positive by more than a diode voltage.

![](images/b4bf268823b255b7432c24cb5b0873b60ac381d52cca423f8d99487a68e1f772.jpg)  
This circuit has hysteresis Regulator starts switching at $\mathsf { V } _ { \mathsf { I N } } = 1 3 \ : \mathsf { V }$ Regulator stops switching at $\mathsf { V } _ { \mathsf { I N } } = 8 \ : \mathsf { V }$

Figure 8-4. Undervoltage Lockout With Hysteresis for Inverting Regulator  
![](images/3e138ad7265df79966b32f9f9927cdec1bfa24e3a1e76285768b76fe92ff7ffc.jpg)  
${ \mathsf { C } } _ { { \mathsf { I N } } } - 6 8 – \mu { \mathsf { F } } ,$ 25-V Tant. Sprague 595D 470 -μF, 50-V Elec. Panasonic HFQ $\mathsf { C o u r { - } } 4 7 \mathsf { - } \mu \mathsf { F } ,$ , 20-V Tant. Sprague 595D 220-μF, 25-V Elec. Panasonic HFQ

Figure 8-5. Inverting −5-V Regulator With Delayed Start-Up  
![](images/2994e699dc45ced2771600e0f27966595094faf010a3061cb8c0147a6bade5c9.jpg)  
Figure 8-6. Inverting Regulator Typical Load Current

Because of differences in the operation of the inverting regulator, the standard design procedure is not used to select the inductor value. In the majority of designs, a 33-μH, 3.5-A inductor is the best choice. Capacitor selection can also be narrowed down to just a few values. Using the values shown in Figure 8-5 will provide good results in the majority of inverting designs.

This type of inverting regulator can require relatively large amounts of input current when starting up, even with light loads. Input currents as high as the LM2596 current limit (approximately 4.5 A) are required for at least 2 ms or more, until the output reaches its nominal output voltage. The actual time depends on the output voltage and the size of the output capacitor. Input power sources that are current limited or sources that can not deliver these currents without getting loaded down, can not work correctly. Because of the relatively high start-up currents required by the inverting topology, TI recommends the delayed start-up feature (C1, R<sub>1</sub>, and $\mathsf { R } _ { 2 } )$ shown in Figure 8-5. By delaying the regulator start-up, the input capacitor is allowed to charge up to a higher voltage before the switcher begins operating. A portion of the high input current required for start-up is now supplied by the input capacitor $( \mathsf { C } _ { \mathsf { I N } } )$ . For severe start-up conditions, the input capacitor can be made much larger than normal.

## 8.3.4 Inverting Regulator Shutdown Methods

Using the ON/OFF pin in a standard buck configuration is simple. To turn the regulator ON, pull the ON/OFF pin below 1.3 V (at ${ 2 5 ^ { \circ } \mathsf C } ,$ referenced to ground). To turn the regulator OFF, pull the ON/OFF pin above 1.3 V. With the inverting configuration, some level shifting is required, because the ground pin of the regulator is no longer at ground, but is now setting at the negative output voltage level. Two different shutdown methods for inverting regulators are shown in Figure 8-7 and Figure 8-8.

![](images/d7b7a01822c58417e2352fdddcac67da6ecf1b2334d348578400f807dcd83e53.jpg)  
Figure 8-7. Inverting Regulator Ground Referenced Shutdown

![](images/a274faff54f91bcb9ce80b63be56ad21f14b5919751b6e908b7f4fdb5255e1b4.jpg)  
Figure 8-8. Inverting Regulator Ground Referenced Shutdown Using Opto Device

## 8.4 Device Functional Modes

## 8.4.1 Discontinuous Mode Operation

The selection guide chooses inductor values suitable for continuous mode operation, but for low current applications or high input voltages, a discontinuous mode design can be a better choice. A discontinuous mode design can use an inductor that can be physically smaller, and can require only one half to one third the inductance value required for a continuous mode design. The peak switch and inductor currents will be higher in a discontinuous design, but at these low load currents (1 A and below), the maximum switch current will still be less than the switch current limit.

Discontinuous operation can have voltage waveforms that are considerably different than a continuous design. The output pin (switch) waveform can have some damped sinusoidal ringing present (see Figure 9-14). This ringing is normal for discontinuous operation, and is not caused by feedback loop instabilities. In discontinuous operation, there is a period of time where neither the switch nor the diode are conducting, and the inductor current has dropped to zero. During this time, a small amount of energy can circulate between the inductor and the switch/diode parasitic capacitance causing this characteristic ringing. Normally this ringing is not a problem, unless the amplitude becomes great enough to exceed the input voltage, and even then, there is very little energy present to cause damage.

Different inductor types or core materials produce different amounts of this characteristic ringing. Ferrite core inductors have very little core loss and therefore produce the most ringing. The higher core loss of powdered iron inductors produce less ringing. If desired, a series RC can be placed in parallel with the inductor to dampen the ringing.

![](images/adada0432522fcb55536b92002c833bb36b45050bcfedcd3caa5d0a36ceb1361.jpg)  
Figure 8-9. Post Ripple Filter Waveform

## 9 Application and Implementation

## Note

Information in the following applications sections is not part of the TI component specification, and TI does not warrant its accuracy or completeness. TI’s customers are responsible for determining suitability of components for their purposes, as well as validating and testing their design implementation to confirm system functionality.

## 9.1 Application Information

## 9.1.1 Input Capacitor $( \mathsf { C } _ { \mathsf { I N } } )$

A low ESR aluminum or tantalum bypass capacitor is required between the input pin and ground pin. It must be placed near the regulator using short leads. This capacitor prevents large voltage transients from occurring at the input, and provides the instantaneous current required each time the switch turns ON.

The important parameters for the input capacitor are the voltage rating and the RMS current rating. Because of the relatively high RMS currents flowing in a input capacitor of the buck converter, this capacitor must be chosen for its RMS current rating rather than its capacitance or voltage ratings, although the capacitance value and voltage rating are directly related to the RMS current rating.

The RMS current rating of a capacitor can be viewed as a power rating of the capacitor. The RMS current flowing through the capacitors internal ESR produces power which causes the internal temperature of the capacitor to rise. The RMS current rating of a capacitor is determined by the amount of current required to raise the internal temperature approximately $1 0 ^ { \circ } \mathsf { C }$ above an ambient temperature of $1 0 5 ^ { \circ } \mathsf { C }$ . The ability of the capacitor to dissipate this heat to the surrounding air will determine the amount of current the capacitor can safely sustain. For a given capacitor value, a higher voltage electrolytic capacitor is physically larger than a lower voltage capacitor, and thus be able to dissipate more heat to the surrounding air, and therefore will have a higher RMS current rating.

The consequences of operating an electrolytic capacitor above the RMS current rating is a shortened operating life. The higher temperature speeds up the evaporation of the capacitor electrolyte, resulting in eventual failure.

Selecting an input capacitor requires consulting the manufacturers data sheet for maximum allowable RMS ripple current. For a maximum ambient temperature of $4 0 ^ { \circ } \mathsf { C } .$ , a general guideline can be to select a capacitor with a ripple current rating of approximately 50% of the DC load current. For ambient temperatures up to $7 0 ^ { \circ } \mathsf { C }$ a current rating of 75% of the DC load current can be a good choice for a conservative design. The capacitor voltage rating must be at least 1.25 times greater than the maximum input voltage, and often a much higher voltage capacitor is required to satisfy the RMS current requirements.

Figure 9-1 shows the relationship between an electrolytic capacitor value, its voltage rating, and the RMS current it is rated for. These curves were obtained from the Nichicon PL series of low-ESR, high-reliability electrolytic capacitors designed for switching regulator applications. Other capacitor manufacturers offer similar types of capacitors, but always check the capacitor data sheet.

Standard electrolytic capacitors typically have much higher ESR numbers, lower RMS current ratings and typically have a shorter operating lifetime.

Because of their small size and excellent performance, surface-mount solid tantalum capacitors are often used for input bypassing, but several precautions must be observed. A small percentage of solid tantalum capacitors can short if the inrush current rating is exceeded. This can happen at turnon when the input voltage is suddenly applied, and of course, higher input voltages produce higher inrush currents. Several capacitor manufacturers do a 100% surge current testing on their products to minimize this potential problem. If high turnon currents are expected, it can be necessary to limit this current by adding either some resistance or inductance before the tantalum capacitor, or select a higher voltage capacitor. As with aluminum electrolytic capacitors, the RMS ripple current rating must be sized to the load current.

## 9.1.2 Feedforward Capacitor (C<sub>FF</sub>)

## Note

For adjustable output voltage version only.

A feedforward capacitor, shown across R2 in Table 9-6, is used when the output voltage is greater than 10 V or when ${ \mathsf { C } } _ { \mathsf { O U T } }$ has a very low ESR. This capacitor adds lead compensation to the feedback loop and increases the phase margin for better loop stability. For $C _ { F F }$ selection, see the Section 9.2.2.2 section.

![](images/ccf5c1c7b0ebe70e6af2206cba3898627b0993e3bbdb39e68f4aff65b91f269e.jpg)  
Figure 9-1. RMS Current Ratings for Low ESR Electrolytic Capacitors (Typical)

## 9.1.3 Output Capacitor (C<sub>OUT</sub>)

An output capacitor is required to filter the output and provide regulator loop stability. Low impedance or low-ESR electrolytic or solid tantalum capacitors designed for switching regulator applications must be used. When selecting an output capacitor, the important capacitor parameters are the 100-kHz ESR, the RMS ripple current rating, voltage rating, and capacitance value. For the output capacitor, the ESR value is the most important parameter.

The output capacitor requires an ESR value that has an upper and lower limit. For low output ripple voltage, a low ESR value is required. This value is determined by the maximum allowable output ripple voltage, typically 1% to 2% of the output voltage. But if the selected capacitor ESR is extremely low, there is a possibility of an unstable feedback loop, resulting in an oscillation at the output. Using the capacitors listed in the tables, or similar types, will provide design solutions under all conditions.

If very low output ripple voltage (less than 15 mV) is required, see Section 9.1.6 for a post ripple filter.

An ESR value of the aluminum electrolytic capacitor is related to the capacitance value and its voltage rating. In most cases, higher voltage electrolytic capacitors have lower ESR values (see Figure 9-2). Often, capacitors with much higher voltage ratings can be required to provide the low ESR values required for low output ripple voltage.

The output capacitor for many different switcher designs often can be satisfied with only three or four different capacitor values and several different voltage ratings. See Table 9-3 and Table 9-4 for typical capacitor values, voltage ratings, and manufacturers capacitor types.

TI does not recommend electrolytic capacitors for temperatures below $- 2 5 \mathrm { ^ \circ C }$ . The ESR rises dramatically at cold temperatures and is typically three times as large at $\mathtt { - 2 5 ^ { \circ } C }$ and as much as 10 times as large at $- 4 0 ^ { \circ } \mathsf { C }$ . See Figure 9-3.

Solid tantalum capacitors have a much better ESR specifications for cold temperatures and TI recommends them for temperatures below $\mathtt { - 2 5 ^ { \circ } C }$

![](images/37b2185223b95f521354c9b8986425f0dbe3c4c1571a860b80cea35010ab18d9.jpg)  
CAPACITOR VOLTAGE RATING (V)  
Figure 9-2. Capacitor ESR versus Capacitor Voltage Rating (Typical Low-ESR Electrolytic Capacitor)

## 9.1.4 Catch Diode

Buck regulators require a diode to provide a return path for the inductor current when the switch turns off. This must be a fast diode and must be placed close to the LM2596 using short leads and short printed-circuit traces.

Because of their very fast switching speed and low forward voltage drop, Schottky diodes provide the best performance, especially in low output voltage applications (5 V and lower). Ultra-fast recovery, or high-efficiency rectifiers are also a good choice, but some types with an abrupt turnoff characteristic can cause instability or EMI problems. Ultra-fast recovery diodes typically have reverse recovery times of 50 ns or less. Rectifiers such as the 1N5400 series are much too slow and must not be used.

![](images/eab6bbc7dcd9511899f3f7907cac9ede192a876d85bfe07c12a882217ce2abce.jpg)  
TEMPERATURE (°C)  
Figure 9-3. Capacitor ESR Change versus Temperature

## 9.1.5 Inductor Selection

All switching regulators have two basic modes of operation; continuous and discontinuous. The difference between the two types relates to the inductor current, whether it is flowing continuously, or if it drops to zero for a period of time in the normal switching cycle. Each mode has distinctively different operating characteristics, which can affect the regulators performance and requirements. Most switcher designs will operate in the discontinuous mode when the load current is low.

The LM2596 (or any of the SIMPLE SWITCHER power converter family) can be used for both continuous or discontinuous modes of operation.

In many cases the preferred mode of operation is the continuous mode, which offers greater output power, lower peak switch, lower inductor and diode currents, and can have lower output ripple voltage. However, the continuous mode does require larger inductor values to keep the inductor current flowing continuously, especially at low output load currents or high input voltages.

To simplify the inductor selection process, an inductor selection guide (nomograph) was designed (see Figure 9-5 through Figure 9-8). This guide assumes that the regulator is operating in the continuous mode, and selects an inductor that will allow a peak-to-peak inductor ripple current to be a certain percentage of the maximum design load current. This peak-to-peak inductor ripple current percentage is not fixed, but is allowed to change as different design load currents are selected (see Figure 9-4.)

![](images/ba65532b9a25879ee60d839ad287bbc125ffdd0451877d55abfea3fff60dabd5.jpg)  
Figure 9-4. (ΔI<sub>IND</sub>) Peak-to-Peak Inductor Ripple Current (as a Percentage of the Load Current) versus Load Current

By allowing the percentage of inductor ripple current to increase for low load currents, the inductor value and size can be kept relatively low.

When operating in the continuous mode, the inductor current waveform ranges from a triangular to a sawtooth type of waveform (depending on the input voltage), with the average value of this current waveform equal to the DC output load current.

Inductors are available in different styles such as pot core, toroid, E-core, bobbin core, and so forth, as well as different core materials, such as ferrites and powdered iron. The least expensive, the bobbin, rod or stick core, consists of wire wound on a ferrite bobbin. This type of construction makes for an inexpensive inductor, but because the magnetic flux is not completely contained within the core, it generates more Electro-Magnetic Interference (EMl). This magnetic flux can induce voltages into nearby printed-circuit traces, thus causing problems with both the switching regulator operation and nearby sensitive circuitry, and can give incorrect scope readings because of induced voltages in the scope probe (see Section 9.1.7).

When multiple switching regulators are located on the same PCB, open-core magnetics can cause interference between two or more of the regulator circuits, especially at high currents. A torroid or E-core inductor (closed magnetic structure) must be used in these situations.

The inductors listed in the selection chart include ferrite E-core construction for Schottky, ferrite bobbin core for Renco and Coilcraft, and powdered iron toroid for Pulse Engineering.

Exceeding the maximum current rating of the inductor can cause the inductor to overheat because of the copper wire losses, or the core can saturate. If the inductor begins to saturate, the inductance decreases rapidly and the inductor begins to look mainly resistive (the DC resistance of the winding). This can cause the switch current to rise very rapidly and force the switch into a cycle-by-cycle current limit, thus reducing the DC output load current. This can also result in overheating of the inductor or the LM2596. Different inductor types have different saturation characteristics, so consider this when selecting an inductor.

The inductor manufacturer's data sheets include current and energy limits to avoid inductor saturation.

For continuous mode operation, see the inductor selection graphs in Figure 9-5 through Figure 9-8.

![](images/40c6714728dc2357509bcd6be67df5565b9360d607a6daa21605249c74f35107.jpg)  
MAXIMUM LOAD CURRENT (A) Figure 9-5. LM2596-3.3

![](images/91ddf1e851539f7fc377da1ebe55afbcf03339f78075d3453dda93e537863e0c.jpg)

![](images/76a8863f224664b84d9c25f13db005464ce2ef841913f7fe349e2449eef48877.jpg)  
MAXIMUM LOAD CURRENT (A)Figure 9-7. LM2596-12

MAXIMUM LOAD CURRENT (A) Figure 9-6. LM2596-5.0  
![](images/352f83ec8bede693c49ed7d04bca76370c293985c94b79c34e4869cef78318da.jpg)  
MAXIMUM LOAD CURRENT (A) Figure 9-8. LM2596-ADJ

Table 9-1. Inductor Manufacturers Part Numbers
<table><tr><td colspan="1" rowspan="2"></td><td colspan="1" rowspan="2">INDUCTANCE(μH)</td><td colspan="1" rowspan="2">CURRENT(A)</td><td colspan="2" rowspan="1">SCHOTT</td><td colspan="2" rowspan="1">RENCO</td><td colspan="2" rowspan="1">PULSE ENGINEERING</td><td colspan="1" rowspan="1">COILCRAFT</td></tr><tr><td colspan="1" rowspan="1">THROUGH-HOLE</td><td colspan="1" rowspan="1">SURFACE-MOUNT</td><td colspan="1" rowspan="1">THROUGH-HOLE</td><td colspan="1" rowspan="1">SURFACE-MOUNT</td><td colspan="1" rowspan="1">THROUGH-HOLE</td><td colspan="1" rowspan="1">SURFACE-MOUNT</td><td colspan="1" rowspan="1">SURFACE-MOUNT</td></tr><tr><td colspan="1" rowspan="1">L15</td><td colspan="1" rowspan="1">22</td><td colspan="1" rowspan="1">0.99</td><td colspan="1" rowspan="1">67148350</td><td colspan="1" rowspan="1">67148460</td><td colspan="1" rowspan="1">RL-1284-22-43</td><td colspan="1" rowspan="1">RL1500-22</td><td colspan="1" rowspan="1">PE-53815</td><td colspan="1" rowspan="1">PE-53815-S</td><td colspan="1" rowspan="1">DO3308-223</td></tr><tr><td colspan="1" rowspan="1">L21</td><td colspan="1" rowspan="1">68</td><td colspan="1" rowspan="1">0.99</td><td colspan="1" rowspan="1">67144070</td><td colspan="1" rowspan="1">67144450</td><td colspan="1" rowspan="1">RL-5471-5</td><td colspan="1" rowspan="1">RL1500-68</td><td colspan="1" rowspan="1">PE-53821</td><td colspan="1" rowspan="1">PE-53821-S</td><td colspan="1" rowspan="1">DO3316-683</td></tr><tr><td colspan="1" rowspan="1">L22</td><td colspan="1" rowspan="1">47</td><td colspan="1" rowspan="1">1.17</td><td colspan="1" rowspan="1">67144080</td><td colspan="1" rowspan="1">67144460</td><td colspan="1" rowspan="1">RL-5471-6</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53822</td><td colspan="1" rowspan="1">PE-53822-S</td><td colspan="1" rowspan="1">DO3316-473</td></tr><tr><td colspan="1" rowspan="1">L23</td><td colspan="1" rowspan="1">33</td><td colspan="1" rowspan="1">1.40</td><td colspan="1" rowspan="1">67144090</td><td colspan="1" rowspan="1">67144470</td><td colspan="1" rowspan="1">RL-5471-7</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53823</td><td colspan="1" rowspan="1">PE-53823-S</td><td colspan="1" rowspan="1">DO3316-333</td></tr><tr><td colspan="1" rowspan="1">L24</td><td colspan="1" rowspan="1">22</td><td colspan="1" rowspan="1">1.70</td><td colspan="1" rowspan="1">67148370</td><td colspan="1" rowspan="1">67148480</td><td colspan="1" rowspan="1">RL-1283-22-43</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53824</td><td colspan="1" rowspan="1">PE-53825-S</td><td colspan="1" rowspan="1">DO3316-223</td></tr><tr><td colspan="1" rowspan="1">L25</td><td colspan="1" rowspan="1">15</td><td colspan="1" rowspan="1">2.10</td><td colspan="1" rowspan="1">67148380</td><td colspan="1" rowspan="1">67148490</td><td colspan="1" rowspan="1">RL-1283-15-43</td><td colspan="1" rowspan="1">一</td><td colspan="1" rowspan="1">PE-53825</td><td colspan="1" rowspan="1">PE-53824-S</td><td colspan="1" rowspan="1">DO3316-153</td></tr><tr><td colspan="1" rowspan="1">L26</td><td colspan="1" rowspan="1">330</td><td colspan="1" rowspan="1">0.80</td><td colspan="1" rowspan="1">67144100</td><td colspan="1" rowspan="1">67144480</td><td colspan="1" rowspan="1">RL-5471-1</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53826</td><td colspan="1" rowspan="1">PE-53826-S</td><td colspan="1" rowspan="1">DO5022P-334</td></tr><tr><td colspan="1" rowspan="1">L27</td><td colspan="1" rowspan="1">220</td><td colspan="1" rowspan="1">1.00</td><td colspan="1" rowspan="1">67144110</td><td colspan="1" rowspan="1">67144490</td><td colspan="1" rowspan="1">RL-5471-2</td><td colspan="1" rowspan="1">一</td><td colspan="1" rowspan="1">PE-53827</td><td colspan="1" rowspan="1">PE-53827-S</td><td colspan="1" rowspan="1">DO5022P-224</td></tr><tr><td colspan="1" rowspan="1">L28</td><td colspan="1" rowspan="1">150</td><td colspan="1" rowspan="1">1.20</td><td colspan="1" rowspan="1">67144120</td><td colspan="1" rowspan="1">67144500</td><td colspan="1" rowspan="1">RL-5471-3</td><td colspan="1" rowspan="1">一</td><td colspan="1" rowspan="1">PE-53828</td><td colspan="1" rowspan="1">PE-53828-S</td><td colspan="1" rowspan="1">DO5022P-154</td></tr><tr><td colspan="1" rowspan="1">L29</td><td colspan="1" rowspan="1">100</td><td colspan="1" rowspan="1">1.47</td><td colspan="1" rowspan="1">67144130</td><td colspan="1" rowspan="1">67144510</td><td colspan="1" rowspan="1">RL-5471-4</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53829</td><td colspan="1" rowspan="1">PE-53829-S</td><td colspan="1" rowspan="1">DO5022P-104</td></tr><tr><td colspan="1" rowspan="1">L30</td><td colspan="1" rowspan="1">68</td><td colspan="1" rowspan="1">1.78</td><td colspan="1" rowspan="1">67144140</td><td colspan="1" rowspan="1">67144520</td><td colspan="1" rowspan="1">RL-5471-5</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53830</td><td colspan="1" rowspan="1">PE-53830-S</td><td colspan="1" rowspan="1">DO5022P-683</td></tr><tr><td colspan="1" rowspan="1">L31</td><td colspan="1" rowspan="1">47</td><td colspan="1" rowspan="1">2.20</td><td colspan="1" rowspan="1">67144150</td><td colspan="1" rowspan="1">67144530</td><td colspan="1" rowspan="1">RL-5471-6</td><td colspan="1" rowspan="1">一</td><td colspan="1" rowspan="1">PE-53831</td><td colspan="1" rowspan="1">PE-53831-S</td><td colspan="1" rowspan="1">DO5022P-473</td></tr><tr><td colspan="1" rowspan="1">L32</td><td colspan="1" rowspan="1">33</td><td colspan="1" rowspan="1">2.50</td><td colspan="1" rowspan="1">67144160</td><td colspan="1" rowspan="1">67144540</td><td colspan="1" rowspan="1">RL-5471-7</td><td colspan="1" rowspan="1">一</td><td colspan="1" rowspan="1">PE-53932</td><td colspan="1" rowspan="1">PE-53932-S</td><td colspan="1" rowspan="1">DO5022P-333</td></tr><tr><td colspan="1" rowspan="1">L33</td><td colspan="1" rowspan="1">22</td><td colspan="1" rowspan="1">3.10</td><td colspan="1" rowspan="1">67148390</td><td colspan="1" rowspan="1">67148500</td><td colspan="1" rowspan="1">RL-1283-22-43</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53933</td><td colspan="1" rowspan="1">PE-53933-S</td><td colspan="1" rowspan="1">DO5022P-223</td></tr><tr><td colspan="1" rowspan="1">L34</td><td colspan="1" rowspan="1">15</td><td colspan="1" rowspan="1">3.40</td><td colspan="1" rowspan="1">67148400</td><td colspan="1" rowspan="1">67148790</td><td colspan="1" rowspan="1">RL-1283-15-43</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53934</td><td colspan="1" rowspan="1">PE-53934-S</td><td colspan="1" rowspan="1">DO5022P-153</td></tr><tr><td colspan="1" rowspan="1">L35</td><td colspan="1" rowspan="1">220</td><td colspan="1" rowspan="1">1.70</td><td colspan="1" rowspan="1">67144170</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5473-1</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-53935</td><td colspan="1" rowspan="1">PE-53935-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L36</td><td colspan="1" rowspan="1">150</td><td colspan="1" rowspan="1">2.10</td><td colspan="1" rowspan="1">67144180</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5473-4</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54036</td><td colspan="1" rowspan="1">PE-54036-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L37</td><td colspan="1" rowspan="1">100</td><td colspan="1" rowspan="1">2.50</td><td colspan="1" rowspan="1">67144190</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5472-1</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54037</td><td colspan="1" rowspan="1">PE-54037-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L38</td><td colspan="1" rowspan="1">68</td><td colspan="1" rowspan="1">3.10</td><td colspan="1" rowspan="1">67144200</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5472-2</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54038</td><td colspan="1" rowspan="1">PE-54038-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L39</td><td colspan="1" rowspan="1">47</td><td colspan="1" rowspan="1">3.50</td><td colspan="1" rowspan="1">67144210</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5472-3</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54039</td><td colspan="1" rowspan="1">PE-54039-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L40</td><td colspan="1" rowspan="1">33</td><td colspan="1" rowspan="1">3.50</td><td colspan="1" rowspan="1">67144220</td><td colspan="1" rowspan="1">67148290</td><td colspan="1" rowspan="1">RL-5472-4</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54040</td><td colspan="1" rowspan="1">PE-54040-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L41</td><td colspan="1" rowspan="1">22</td><td colspan="1" rowspan="1">3.50</td><td colspan="1" rowspan="1">67144230</td><td colspan="1" rowspan="1">67148300</td><td colspan="1" rowspan="1">RL-5472-5</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54041</td><td colspan="1" rowspan="1">PE-54041-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L42</td><td colspan="1" rowspan="1">150</td><td colspan="1" rowspan="1">2.70</td><td colspan="1" rowspan="1">67148410</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5473-4</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54042</td><td colspan="1" rowspan="1">PE-54042-S</td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L43</td><td colspan="1" rowspan="1">100</td><td colspan="1" rowspan="1">3.40</td><td colspan="1" rowspan="1">67144240</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5473-2</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54043</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1"></td></tr><tr><td colspan="1" rowspan="1">L44</td><td colspan="1" rowspan="1">68</td><td colspan="1" rowspan="1">3.40</td><td colspan="1" rowspan="1">67144250</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">RL-5473-3</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1">PE-54044</td><td colspan="1" rowspan="1"></td><td colspan="1" rowspan="1"></td></tr></table>

## 9.1.6 Output Voltage Ripple and Transients

The output voltage of a switching power supply operating in the continuous mode will contain a sawtooth ripple voltage at the switcher frequency, and can also contain short voltage spikes at the peaks of the sawtooth waveform.

The output ripple voltage is a function of the inductor sawtooth ripple current and the ESR of the output capacitor. A typical output ripple voltage can range from approximately 0.5% to 3% of the output voltage. To obtain low ripple voltage, the ESR of the output capacitor must be low; however, exercise caution when using extremely low ESR capacitors because they can affect the loop stability, resulting in oscillation problems. TI recommends a post ripple filter if very low output ripple voltage is required (less than 20 mV) (see Figure 9-10). The inductance required is typically between 1 μH and 5 μH, with low DC resistance, to maintain good load regulation. A low ESR output filter capacitor is also required to assure good dynamic load response and ripple reduction. The ESR of this capacitor can be as low as desired, because it is out of the regulator feedback loop. Figure 8-9 shows a typical output ripple voltage, with and without a post ripple filter.

When observing output ripple with a scope, it is essential that a short, low inductance scope probe ground connection be used. Most scope probe manufacturers provide a special probe terminator which is soldered onto the regulator board, preferably at the output capacitor. This provides a very short scope ground, thus eliminating the problems associated with the 3-inch ground lead normally provided with the probe, and provides a much cleaner and more accurate picture of the ripple voltage waveform.

The voltage spikes are caused by the fast switching action of the output switch and the diode, the parasitic inductance of the output filter capacitor, and its associated wiring. To minimize these voltage spikes, the output capacitor must be designed for switching regulator applications, and the lead lengths must be kept very short. Wiring inductance, stray capacitance, as well as the scope probe used to evaluate these transients, all contribute to the amplitude of these spikes.

When a switching regulator is operating in the continuous mode, the inductor current waveform ranges from a triangular to a sawtooth type of waveform (depending on the input voltage). For a given input and output voltage, the peak-to-peak amplitude of this inductor current waveform remains constant. As the load current increases or decreases, the entire sawtooth current waveform also rises and falls. The average value (or the center) of this current waveform is equal to the DC load current.

If the load current drops to a low enough level, the bottom of the sawtooth current waveform reaches zero, and the switcher smoothly changes from a continuous to a discontinuous mode of operation. Most switcher designs (regardless of how large the inductor value is) is forced to run discontinuous if the output is lightly loaded. This is a perfectly acceptable mode of operation.

![](images/2b6308cf3482062b4a81b1e73883e390bdcb0707fc751240a78d9ba14918859a.jpg)  
Figure 9-9. Peak-to-Peak Inductor Ripple Current versus Load Current

In a switching regulator design, knowing the value of the peak-to-peak inductor ripple current (ΔI<sub>IND</sub>) can be useful for determining a number of other circuit parameters. Parameters such as peak inductor or peak switch current, minimum load current before the circuit becomes discontinuous, output ripple voltage, and output capacitor ESR can all be calculated from the peak-to-peak $\Delta \mathfrak { h } _ { \mathsf { N D } }$ . When the inductor nomographs in Figure 9-5 through Figure 9-8 are used to select an inductor value, the peak-to-peak inductor ripple current can immediately be determined. Figure 9-9 shows the range of $( \Delta \mathsf { I } _ { \mathsf { I N D } } )$ that can be expected for different load currents. Figure 9-9 also shows how the peak-to-peak inductor ripple current $( \Delta \mathsf { I } _ { \mathsf { I N D } } )$ changes as you go from the lower border to the upper border (for a given load current) within an inductance region. The upper border represents a higher input voltage, while the lower border represents a lower input voltage.

These curves are only correct for continuous mode operation, and only if the inductor selection guides are used to select the inductor value.

Consider the following example:

${ \mathsf { V } } _ { { \mathsf { O U T } } } = 5 { \mathsf { V } } ,$ maximum load current of 2.5 A

$\mathsf { V } _ { \mathsf { I N } } = 1 2 \mathsf { V } ,$ nominal, varying between 10 V and 16 V.

The selection guide in Figure 9-6 shows that the vertical line for a 2.5-A load current and the horizontal line for the 12-V input voltage intersect approximately midway between the upper and lower borders of the 33-μH inductance region. A 33-μH inductor allows a peak-to-peak inductor current $( \Delta \mathsf { I } _ { \mathsf { I N D } } )$ , which is a percentage of the maximum load current, to flow. In Figure 9-9, follow the 2.5-A line approximately midway into the inductance region, and read the peak-to-peak inductor ripple current $( \Delta \mathsf { I } _ { \mathsf { I N D } } )$ on the left hand axis (approximately 620 mAp-p).

As the input voltage increases to 16 V, approaching the upper border of the inductance region, the inductor ripple current increases. Figure 9-9 shows that for a load current of 2.5 A, the peak-to-peak inductor ripple current $( \Delta \mathsf { I } _ { \mathsf { I N D } } )$ is 620 mA with 12 $V _ { \mathsf { I N } }$ , and can range from 740 mA at the upper border $( 1 6 \vee _ { \mathsf { I N } } )$ to 500 mA at the lower border $( 1 0 \vee _ { \mathsf { N } } )$

After the $\Delta \mathsf { I } _ { \mathsf { I N D } }$ value is known, use these equations to calculate additional information about the switching regulator circuit.

$$
\mathrm { P e a k \ I n d u c t o r \ o r \ p e a k \ s w i t c h \ c u r r e n t } = \left( \mathrm { I _ { L O A D } } + { \frac { \Delta t _ { \mathrm { I N D } } } { 2 } } \right) = \left( 2 . 5 \mathrm { A } + { \frac { 0 . 6 2 \mathrm { A } } { 2 } } \right) = 2 . 8 1 \mathrm { A }\tag{1}
$$

$$
\mathrm { M i n i m u m \ l o a d \ c u r r e n t \ b e f o r e \ t h e \ c i r c u i t b e c o m e s \ d i s c o n t i n u o u s = \frac { \Delta 1 _ { \mathrm { I N D } } } { 2 } = \frac { 0 . 6 2 \mathrm { A } } { 2 } = 0 . 3 1 \mathrm { A } }\tag{2}
$$

$$
{ \mathrm { O u t p u t ~ R i p p l e ~ V o l t a g e } } = ( \Delta \operatorname { I } _ { \mathrm { I N D } } ) ( { \mathrm { E S R ~ o f ~ C _ { 0 U T } } } ) = ( 0 . 6 2 \operatorname { A } ) ( 0 . 1 \Omega ) = 6 2 \ { \mathrm { m V } } _ { p p }\tag{3}
$$

$$
\mathrm { E S R ~ o f ~ C _ { 0 U T } = \left( \frac { \mathrm { 0 u t p u t ~ R i p p l e ~ V o l t a g e } } { \Delta I _ { \mathrm { I N D } } } \right) = \frac { 0 . 0 6 2 ~ V } { 0 . 6 2 ~ A } = 0 . 1 ~ \Omega }\tag{4}
$$

## 9.1.7 Open-Core Inductors

Another possible source of increased output ripple voltage or unstable operation is from an open-core inductor. Ferrite bobbin or stick inductors have magnetic lines of flux flowing through the air from one end of the bobbin to the other end. These magnetic lines of flux will induce a voltage into any wire or PCB copper trace that comes within the inductor magnetic field. The strength of the magnetic field, the orientation and location of the PC copper trace to the magnetic field, and the distance between the copper trace and the inductor determine the amount of voltage generated in the copper trace. Another way of looking at this inductive coupling is to consider the PCB copper trace as one turn of a transformer (secondary) with the inductor winding as the primary. Many millivolts can be generated in a copper trace located near an open-core inductor, which can cause stability problems or high output ripple voltage problems.

If unstable operation is seen, and an open-core inductor is used, it is possible that the location of the inductor with respect to other PC traces can be the problem. To determine if this is the problem, temporarily raise the inductor away from the board by several inches and then check circuit operation. If the circuit now operates correctly, then the magnetic flux from the open core inductor is causing the problem. Substituting a closed core inductor such as a torroid or E-core will correct the problem, or re-arranging the PC layout can be necessary. Magnetic flux cutting the IC device ground trace, feedback trace, or the positive or negative traces of the output capacitor must be minimized.

Sometimes, placing a trace directly beneath a bobbin inductor will provide good results, provided it is exactly in the center of the inductor (because the induced voltages cancel themselves out). However, problems can arise if the trace is off center one direction or the other. If flux problems are present, even the direction of the inductor winding can make a difference in some circuits.

This discussion on open core inductors is not to frighten users, but to alert users on what kind of problems to watch out for. Open-core bobbin or stick inductors are an inexpensive, simple way of making a compact, efficient inductor, and they are used by the millions in many different applications.

## 9.2 Typical Applications

## 9.2.1 LM2596 Fixed Output Series Buck Regulator

![](images/83f074a9b455b6887080a3e4d8f1137c7ccd8d6ed4cbe5dc969975c770537863.jpg)  
C<sub>IN</sub> — 470-μF, 50-V, Aluminum Electrolytic Nichicon PL Series ${ \mathsf { C } } _ { { \mathsf { O U T } } } - 2 2 0 { \mathsf { - } } { \mathsf { \mu \mathsf { F } } } ,$ 25-V Aluminum Electrolytic, Nichicon PL Series D1 — 5-A, 40-V Schottky Rectifier, 1N5825 L1 — 68 μH, L38

Figure 9-10. Fixed Output Voltage Version

## 9.2.1.1 Design Requirements

Table 9-2 lists the design parameters for this example.

Table 9-2. Design Parameters
<table><tr><td rowspan=1 colspan=1>PARAMETER</td><td rowspan=1 colspan=1>EXAMPLE VALUE</td></tr><tr><td rowspan=1 colspan=1>Regulated Output Voltage (3.3 V, 5 V or 12 V),VOUT</td><td rowspan=1 colspan=1>5V</td></tr><tr><td rowspan=1 colspan=1>Maximum DC Input Voltage, VIN(max)</td><td rowspan=1 colspan=1>12 V</td></tr><tr><td rowspan=1 colspan=1>Maximum Load Current, ILoAD(max)</td><td rowspan=1 colspan=1>3A</td></tr></table>

## 9.2.1.2 Detailed Design Procedure

## 9.2.1.2.1 Custom Design with WEBENCH® Tools

Click here to create a custom design using the LM2596 device with the WEBENCH Power Designer.

1. Start by entering your V<sub>IN</sub>, V<sub>OUT</sub> and I<sub>OUT</sub> requirements.

2. Optimize your design for key parameters like efficiency, footprint and cost using the optimizer dial and compare this design with other possible solutions from Texas Instruments.

3. WEBENCH Power Designer provides you with a customized schematic along with a list of materials with real time pricing and component availability.

4. In most cases, you will also be able to:

• Run electrical simulations to see important waveforms and circuit performance,

• Run thermal simulations to understand the thermal performance of your board,

• Export your customized schematic and layout into popular CAD formats,

• Print PDF reports for the design, and share your design with colleagues.

5. Get more information about WEBENCH tools at www.ti.com/webench.

## 9.2.1.2.2 Inductor Selection (L1)

1. Select the correct inductor value selection guide from Figure 9-5, Figure 9-6, or Figure 9-7 (output voltages of 3.3 V, 5 V, or 12 V respectively). Use the inductor selection guide for the 5-V version shown in Figure 9-6.

2. From the inductor value selection guide, identify the inductance region intersected by the maximum input voltage line and the maximum load current line. Each region is identified by an inductance value and an inductor code (LXX). From the inductor value selection guide shown in Figure 9-6, the inductance region intersected by the 12-V horizontal line and the 3-A vertical line is 33 μH, and the inductor code is L40.

3. Select an appropriate inductor from the four manufacturer's part numbers listed in Table 9-1. The inductance value required is 33 μH. See row L40 of Table 9-1 and choose an inductor part number from any of the manufacturers shown. In most instances, both through-hole and surface-mount inductors are available.

## 9.2.1.2.3 Output Capacitor Selection (C<sub>OUT</sub>)

1. In the majority of applications, low ESR (Equivalent Series Resistance) electrolytic capacitors between 82 μF and 820 μF and low ESR solid tantalum capacitors between 10 μF and 470 μF provide the best results. This capacitor must be placed close to the IC using short capacitor leads and short copper traces. Do not use capacitors larger than 820 μF .

## Note

## For additional information, see section on output capacitors in Table 9-3.

2. To simplify the capacitor selection procedure, see Table 9-3 for quick design component selection. This table contains different input voltages, output voltages, and load currents, and lists various inductors and output capacitors that will provide the best design solutions.

From Table 9-3, locate the 5-V output voltage section. In the load current column, choose the load current line that is closest to the current required for the application; for this example, use the 3-A line. In the maximum input voltage column, select the line that covers the input voltage required for the application; in this example, use the 15-V line. The rest of the line shows recommended inductors and capacitors that will provide the best overall performance.

Table 9-3. LM2596 Fixed Voltage Quick Design Component Selection Table
<table><tr><td rowspan=2 colspan=3>CONDITIONS</td><td rowspan=2 colspan=2>INDUCTOR</td><td rowspan=1 colspan=4>OUTPUT CAPACITOR</td></tr><tr><td rowspan=1 colspan=2>THROUGH-HOLE ELECTROLYTIC</td><td rowspan=1 colspan=2>SURFACE-MOUNT TANTALUM</td></tr><tr><td rowspan=1 colspan=1>OUTPUTVOLTAGE(V)</td><td rowspan=1 colspan=1>LOADCURRENT(A)</td><td rowspan=1 colspan=1>MAX INPUTVOLTAGE(V)</td><td rowspan=1 colspan=1>INDUCTANCE(μH)</td><td rowspan=1 colspan=1>INDUCTOR(#)</td><td rowspan=1 colspan=1>PANASONICHFQ SERIES(μF/V)</td><td rowspan=1 colspan=1>NICHICONPL SERIES(μF/V)</td><td rowspan=1 colspan=1>AVX TPSSERIES(μF/V)</td><td rowspan=1 colspan=1>SPRAGUE595D SERIES(μF/V)</td></tr><tr><td rowspan=7 colspan=1>3.3</td><td rowspan=4 colspan=1>3</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>560/16</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1>7</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>560/35</td><td rowspan=1 colspan=1>560/35</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1>10</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>680/35</td><td rowspan=1 colspan=1>680/35</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>33</td><td rowspan=1 colspan=1>L40</td><td rowspan=1 colspan=1>560/35</td><td rowspan=1 colspan=1>470/35</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>6</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L33</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>470/35</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>10</td><td rowspan=1 colspan=1>33</td><td rowspan=1 colspan=1>L32</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>47</td><td rowspan=1 colspan=1>L39</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>270/50</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=7 colspan=1>5</td><td rowspan=4 colspan=1>3</td><td rowspan=1 colspan=1>8</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>560/16</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=1 colspan=1>10</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>560/25</td><td rowspan=1 colspan=1>560/25</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=1 colspan=1>15</td><td rowspan=1 colspan=1>33</td><td rowspan=1 colspan=1>L40</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>47</td><td rowspan=1 colspan=1>L39</td><td rowspan=1 colspan=1>330/35</td><td rowspan=1 colspan=1>270/35</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>9</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L33</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>560/16</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td></tr><tr><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>20</td><td rowspan=1 colspan=1>68</td><td rowspan=1 colspan=1>L38</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>100/10</td><td rowspan=1 colspan=1>270/10</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>68</td><td rowspan=1 colspan=1>L38</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>100/10</td><td rowspan=1 colspan=1>270/10</td></tr><tr><td rowspan=7 colspan=1>12</td><td rowspan=4 colspan=1>3</td><td rowspan=1 colspan=1>15</td><td rowspan=1 colspan=1>22</td><td rowspan=1 colspan=1>L41</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>180/16</td></tr><tr><td rowspan=1 colspan=1>18</td><td rowspan=1 colspan=1>33</td><td rowspan=1 colspan=1>L40</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>180/16</td></tr><tr><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>68</td><td rowspan=1 colspan=1>L44</td><td rowspan=1 colspan=1>180/25</td><td rowspan=1 colspan=1>180/25</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>120/20</td></tr><tr><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>68</td><td rowspan=1 colspan=1>L44</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>180/35</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>120/20</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>15</td><td rowspan=1 colspan=1>33</td><td rowspan=1 colspan=1>L32</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>180/16</td></tr><tr><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>20</td><td rowspan=1 colspan=1>68</td><td rowspan=1 colspan=1>L38</td><td rowspan=1 colspan=1>180/25</td><td rowspan=1 colspan=1>180/25</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>120/20</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>40</td><td rowspan=1 colspan=1>150</td><td rowspan=1 colspan=1>L42</td><td rowspan=1 colspan=1>82/25</td><td rowspan=1 colspan=1>82/25</td><td rowspan=1 colspan=1>68/20</td><td rowspan=1 colspan=1>68/25</td></tr></table>

The capacitor list contains both through-hole electrolytic and surface-mount tantalum capacitors from four different capacitor manufacturers. TI recommends that both the manufacturers and the manufacturer's series that are listed in Table 9-3.

In this example aluminum electrolytic capacitors from several different manufacturers are available with the range of ESR numbers required.

• 330-μF, 35-V Panasonic HFQ Series

• 330-μF, 35-V Nichicon PL Series

3. The capacitor voltage rating for electrolytic capacitors must be at least 1.5 times greater than the output voltage, and often require much higher voltage ratings to satisfy the low ESR requirements for low output ripple voltage.

For a 5-V output, a capacitor voltage rating of at least 7.5 V is required. But even a low ESR, switching grade, 220-μF, 10-V aluminum electrolytic capacitor can exhibit approximately 225 mΩ of ESR (see Figure 9-2 for the ESR versus voltage rating). This amount of ESR can result in relatively high output ripple voltage. To reduce the ripple to 1% or less of the output voltage, a capacitor with a higher value or with a higher voltage rating (lower ESR) must be selected. A 16-V or 25-V capacitor will reduce the ripple voltage by approximately half.

## 9.2.1.2.4 Catch Diode Selection (D1)

1. The catch diode current rating must be at least 1.3 times greater than the maximum load current. Also, if the power supply design must withstand a continuous output short, the diode must have a current rating equal to the maximum current limit of the LM2596. The most stressful condition for this diode is an overload or shorted output condition. See Table 9-4. In this example, a 5-A, 20-V, 1N5823 Schottky diode will provide the best performance, and will not be overstressed even for a shorted output.

Table 9-4. Diode Selection Table
<table><tr><td rowspan=3 colspan=1>VR</td><td rowspan=1 colspan=8>3-A DIODES</td><td rowspan=1 colspan=6>4-A TO 6-A DIODES</td></tr><tr><td rowspan=1 colspan=3>SURFACE-MOUNT</td><td rowspan=1 colspan=5>THROUGH-HOLE</td><td rowspan=1 colspan=4>SURFACE-MOUNT</td><td rowspan=1 colspan=2>THROUGH-HOLE</td></tr><tr><td rowspan=1 colspan=1>SCHOTTKY</td><td rowspan=1 colspan=2>ULTRA FASTRECOVERY</td><td rowspan=1 colspan=1>SCHOTTKY</td><td rowspan=1 colspan=4>ULTRA FASTRECOVERY</td><td rowspan=1 colspan=2>SCHOTTKY</td><td rowspan=1 colspan=2>ULTRA FASTRECOVERY</td><td rowspan=1 colspan=1>SCHOTTKY</td><td rowspan=1 colspan=1>ULTRA FASTRECOVERY</td></tr><tr><td rowspan=5 colspan=1>20 V</td><td rowspan=3 colspan=1></td><td rowspan=5 colspan=2>All ofthesediodesare</td><td rowspan=3 colspan=1>1N5820</td><td rowspan=3 colspan=4>All of</td><td></td><td></td><td></td><td></td><td></td><td></td></tr><tr><td rowspan=2 colspan=3></td><td></td><td></td><td></td><td></td><td></td></tr><tr><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2>All of</td><td rowspan=1 colspan=1>SR502</td><td rowspan=10 colspan=1>All ofthesediodesarerated toat least50V.</td></tr><tr><td rowspan=1 colspan=1>SK32</td><td rowspan=1 colspan=1>SR302</td><td rowspan=2 colspan=4>thesediodesare</td><td rowspan=1 colspan=2></td><td rowspan=2 colspan=2>thesediodesare</td><td rowspan=1 colspan=1>1N5823</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>MBR320</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>SB520</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=5 colspan=1>30 V</td><td rowspan=3 colspan=1>30WQ03</td><td rowspan=5 colspan=2>rated toat least50V.</td><td rowspan=3 colspan=1></td><td rowspan=3 colspan=2>1N5821</td><td rowspan=3 colspan=4>rated to</td><td></td><td></td><td></td></tr><tr><td rowspan=2 colspan=2>ed to</td><td></td><td></td><td></td></tr><tr><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2></td><td rowspan=3 colspan=2>rated toat least50V.</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1>SK33</td><td rowspan=1 colspan=1>MBR330</td><td rowspan=2 colspan=4>at least50V.</td><td rowspan=1 colspan=2>50WQ03</td><td rowspan=1 colspan=1>SR503</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>31DQ03</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>1N5824</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>1N5822</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>SB530</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1>40 V</td><td rowspan=1 colspan=1>SK34</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>SR304</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2>50WQ04</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>SR504</td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>MBRS340</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>MBR340</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>1N5825</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>30WQ04</td><td rowspan=1 colspan=2>MURS320</td><td rowspan=1 colspan=1>31DQ04</td><td rowspan=1 colspan=4>MUR320</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2>MURS620</td><td rowspan=1 colspan=1>SB540</td><td rowspan=1 colspan=1>MUR620</td></tr><tr><td rowspan=1 colspan=1>50 V</td><td rowspan=1 colspan=1>SK35</td><td rowspan=1 colspan=2>30WF10</td><td rowspan=1 colspan=1>SR305</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2>50WF10</td><td rowspan=1 colspan=1></td><td rowspan=1 colspan=1>HER601</td></tr><tr><td rowspan=1 colspan=1>or</td><td rowspan=1 colspan=1>MBRS360</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>MBR350</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2>50WQ05</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>SB550</td><td rowspan=1 colspan=1></td></tr><tr><td rowspan=1 colspan=1>More</td><td rowspan=1 colspan=1>30WQ05</td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>31DQ05</td><td rowspan=1 colspan=4></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=2></td><td rowspan=1 colspan=1>50SQ080</td><td rowspan=1 colspan=1></td></tr></table>

2. The reverse voltage rating of the diode must be at least 1.25 times the maximum input voltage.

3. This diode must be fast (short reverse recovery time) and must be placed close to the LM2596 using short leads and short-printed circuit traces. Because of their fast switching speed and low forward voltage drop, Schottky diodes provide the best performance and efficiency, and must be the first choice, especially in low output voltage applications. Ultra-fast recovery, or high-efficiency rectifiers also provide good results. Ultra-fast recovery diodes typically have reverse recovery times of 50 ns or less. Rectifiers such as the 1N5400 series must not be used because they are too slow.

## 9.2.1.2.5 Input Capacitor (C<sub>IN</sub>)

A low ESR aluminum or tantalum bypass capacitor is required between the input pin and ground pin to prevent large voltage transients from appearing at the input. This capacitor must be placed close to the IC using short leads. In addition, the RMS current rating of the input capacitor must be selected to be at least ½ the DC load current. The capacitor manufacturers data sheet must be checked to assure that this current rating is not exceeded. Figure 9-1 shows typical RMS current ratings for several different aluminum electrolytic capacito values.

For an aluminum electrolytic, the capacitor voltage rating must be approximately 1.5 times the maximum input voltage. Exercise caution if solid tantalum capacitors are used (see Section 9.1.1). The tantalum capacitor voltage rating must be 2 times the maximum input voltage and TI recommends that they be surge current tested by the manufacturer.

Use caution when using ceramic capacitors for input bypassing, because it can cause severe ringing at the $V _ { \sf I N }$ pin.

V<sub>OUT</sub> = 5 V, I<sub>LOAD</sub> = 500 mA to 2 A, L = 32 μH, C<sub>OUT</sub> = 220

The important parameters for the Input capacitor are the input voltage rating and the RMS current rating. With a nominal input voltage of 12 V, an aluminum electrolytic capacitor with a voltage rating greater than 18 V $( 1 . 5 \times \mathsf { V } _ { \mathsf { I N } } )$ is necessary. The next higher capacitor voltage rating is 25 V.

The RMS current rating requirement for the input capacitor in a buck regulator is approximately ½ the DC load current. In this example, with a 3-A load, a capacitor with a RMS current rating of at least 1.5 A is required. Figure 9-1 can be used to select an appropriate input capacitor. From the curves, locate the 35-V line and note which capacitor values have RMS current ratings greater than 1.5 A. A 680-μF, 35-V capacitor can be used.

For a through-hole design, a 680-μF, 35-V electrolytic capacitor (Panasonic HFQ series or Nichicon PL series or equivalent) can be adequate. Other types or other manufacturers' capacitors can be used provided the RMS ripple current ratings are adequate.

For surface-mount designs, solid tantalum capacitors can be used, but exercise caution with regard to the capacitor surge current rating (see Section 9.1.1 in this data sheet). The TPS series available from AVX, and the 593D series from Sprague are both surge current tested.

## 9.2.1.3 Application Curves

![](images/481efad3cb1f597ae51c15fc4c0373d5a2e71410c1b59ad2515191f13bcedfec.jpg)  
Continuous Mode Switching Waveforms $\mathsf { V } _ { \mathsf { I N } } = 2 0 \mathsf { V } , \mathsf { V } _ { \mathsf { O U T } } = 5$ V, I<sub>LOAD</sub> = 2 A, L = 32 μH, $\mathsf { C } _ { \mathsf { O U T } } = 2 2 0$ μF, C<sub>OUT</sub> ESR = 50 mΩ A: Output Pin Voltage, 10 V/div. B: Inductor Current 1 A/div. C: Output Ripple Voltage, 50 mV/div.  
Figure 9-11. Horizontal Time Base: 2 μs/div

![](images/4d98ede1398fccc9ba1f6c8a10072626844c1f682d8af12e56c4ccfc91cc5836.jpg)  
Load Transient Response for Continuous Mode $\mathsf { V } _ { | \mathsf { N } } = 2 0 \mathsf { V } ,$  
μF, C<sub>OUT</sub> ESR = 50 mΩ A: Output Voltage, 100 mV/div. (AC) B: 500-mA to 2-A Load Pulse  
Figure 9-12. Horizontal Time Base: 100 μs/div

## 9.2.2 LM2596 Adjustable Output Series Buck Regulator

![](images/d992f03fd23a3162910b80984ba1007e89422f0745f204d810aa9ee6c9253cf7.jpg)

$v _ { 0 \cup \tau } = v _ { \mathsf { R E F } } \left( 1 + \frac { \mathsf { R } _ { 2 } } { \mathsf { R } _ { 1 } } \right)$ where $\mathsf { V } _ { \mathsf { R E F } } = 1 . 2 3 \lor \mathsf { \Omega } ^ { \mathsf { R } _ { 2 } = \mathsf { R } _ { 1 } \left( \frac { \mathsf { V } _ { \mathsf { O U T } } } { \mathsf { V } _ { \mathsf { R E F } } } - 1 \right) }$ Select $\mathsf { R } _ { 1 }$ to be approximately 1 kΩ, use a 1% resistor for best stability. $C _ { \mathsf { I N } }$ — 470-μF, 50-V, Aluminum Electrolytic Nichicon PL Series $\mathsf { C } _ { 0 \mathsf { U T } } - 2 2 0 \mathsf { - } \mu \mathsf { F }$ , 35-V Aluminum Electrolytic, Nichicon PL Series $\mathsf { D } 1 - 5 \mathsf { - A } ,$ 40-V Schottky Rectifier, 1N5825 L1 — 68 μH, L38 R1 — 1 kΩ, 1% $\complement _ { F F } -$ See Section 9.1.2

Figure 9-13. Adjustable Output Voltage Version

## 9.2.2.1 Design Requirements

Table 9-5 lists the design parameters for this example.

Table 9-5. Design Parameters
<table><tr><td rowspan=1 colspan=1>PARAMETER</td><td rowspan=1 colspan=1>EXAMPLE VALUE</td></tr><tr><td rowspan=1 colspan=1>Regulated output voltage (3.3V, 5V or 12V), $\mathsf { V } _ { \mathsf { O U T } }$ </td><td rowspan=1 colspan=1>20 V</td></tr><tr><td rowspan=1 colspan=1>Maximum DC input voltage, VIn(max)</td><td rowspan=1 colspan=1>28 V</td></tr><tr><td rowspan=1 colspan=1>Maximum load current, ILoAD(max)</td><td rowspan=1 colspan=1>3A</td></tr><tr><td rowspan=1 colspan=1>Switching frequency, F</td><td rowspan=1 colspan=1>Fixed at a nominal 150 kHz</td></tr></table>

## 9.2.2.2 Detailed Design Procedure

## 9.2.2.2.1 Programming Output Voltage

Select $\mathsf { R } _ { 1 }$ and $\mathsf { R } _ { 2 } ,$ , as shown in Table 9-6

Use Equation 5 to select the appropriate resistor values.

$$
\mathrm { V _ { 0 U T } = V _ { R E F } \left( 1 + \frac { R _ { 2 } } { R _ { 1 } } \right) w h e r e V _ { R E F } = 1 . 2 3 V }\tag{5}
$$

Select a value for $\mathsf { R } _ { 1 }$ between 240 Ω and 1.5 kΩ. The lower resistor values minimize noise pickup in the sensitive feedback pin. (For the lowest temperature coefficient and the best stability with time, use 1% metal film resistors.). Calculate ${ \sf R } _ { 2 }$ with Equation 6.

$$
\mathsf { R } _ { 2 } = \mathrm { R } _ { 1 } \bigg ( \frac { \mathsf { V } _ { 0 \mathrm { U T } } } { \mathsf { V } _ { \mathrm { R E F } } } - 1 \bigg )\tag{6}
$$

Select $\mathsf { R } _ { 1 }$ to be 1 kΩ, 1%. Solve for ${ \sf R } _ { 2 }$ in Equation 7.

$$
\mathrm { R } _ { 2 } = \mathrm { R } _ { 1 } \bigg ( \frac { \mathrm { V } _ { 0 \mathrm { U T } } } { \mathrm { V } _ { \mathrm { R E F } } } - 1 \bigg ) = 1 \mathrm { k } \Omega \Big ( \frac { 2 0 \mathrm { V } } { 1 . 2 3 \mathrm { V } } - 1 \Big )\tag{7}
$$

$\mathsf { R } _ { 2 } = 1 \mathrm { ~ k ~ } ( 1 6 . 2 6 - 1 ) = 1 5 . 2 6 \mathrm { ~ k ~ } ,$ closest 1% value is 15.4 kΩ.

$$
\mathsf { R } _ { 2 } = 1 5 . 4 \mathsf { k } \Omega .
$$

## 9.2.2.2.2 Inductor Selection (L1)

1. Calculate the inductor Volt • microsecond constant E × T $( \mathsf { V } \times \mathsf { \mu } \mathsf { s } )$ , with :

$$
\mathrm { E ^ { * } T = ( V _ { I N } - V _ { O U T } - V _ { S A T } ) ( \frac { V _ { O U T } + V _ { D } } { V _ { I N } - V _ { S A T } + V _ { D } } ) ( \frac { 1 0 0 0 } { 1 5 0 \mathrm { k H z } } ) }\tag{8}
$$

where

$\mathsf { V } _ { \mathsf { S A T } }$ = internal switch saturation voltage = 1.16 V

$\mathsf { V } _ { \mathsf { D } } =$ diode forward voltage drop = 0.5 V

Calculate the inductor Volt • microsecond constant

$$
( \mathsf { E } \times \mathsf { T } ) ,
$$

$$
\mathrm { E ^ { * } T = ( 2 8 \vee - 2 0 \vee - 1 . 1 6 \vee ) \Big ( \frac { 2 0 \vee + 0 . 5 \vee } { 2 8 \vee - 1 . 1 6 \vee + 0 . 0 5 \vee } \Big ) \Big ( \frac { 1 0 0 0 } { 1 5 0 \vee \mathrm { H z } } \Big ) = 3 4 . 2 \Big ( \mathrm { V ^ { * } } \mu s \Big ) }\tag{9}
$$

2. Use the $\mathsf { E } \times \mathsf { T }$ value from the previous formula and match it with the $\mathsf { E } \times$ T number on the vertical axis of the Inductor Value Selection Guide shown in Figure 9-8.

$$
\mathsf { E } \times \mathsf { T } = 3 4 . 2 \left( \mathsf { V } \times \mathsf { \mu s } \right)
$$

3. On the horizontal axis, select the maximum load current.

$$
\mathsf { I } _ { \mathsf { L O A D } } ( \mathsf { m a x } ) = 3 \mathsf { A }
$$

4. Identify the inductance region intersected by the E × T value and the maximum load current value. Each region is identified by an inductance value and an inductor code (LXX). From the inductor value selection guide shown in Figure 9-8, the inductance region intersected by the 34 (V • μs) horizontal line and the 3-A vertical line is 47 μH, and the inductor code is L39.

5. Select an appropriate inductor from the manufacturers' part numbers listed in Table 9-1. From the table in Table 9-1, locate line L39, and select an inductor part number from the list of manufacturers part numbers.

## 9.2.2.2.3 Output Capacitor Selection (C<sub>OUT</sub>)

1. In the majority of applications, low ESR electrolytic or solid tantalum capacitors between 82 μF and 820 μF provide the best results. This capacitor must be placed close to the IC using short capacitor leads and short copper traces. Do not use capacitors larger than 820 μF.

## Note

For additional information, see section on output capacitors in Section 9.1.3 section.

2. To simplify the capacitor selection procedure, see Table 9-6 for a quick design guide. This table contains different output voltages, and lists various output capacitors that will provide the best design solutions.

From Table 9-6, locate the output voltage column. From that column, locate the output voltage closest to the output voltage in your application. In this example, select the 24-V line. Under the Section 9.1.3 section, select a capacitor from the list of through-hole electrolytic or surface-mount tantalum types from four different capacitor manufacturers. TI recommends that both the manufacturers and the manufacturers' series that are listed in Table 9-6 be used.

In this example, through hole aluminum electrolytic capacitors from several different manufacturers are available.

• 220-μF, 35-V Panasonic HFQ Series

• 150-μF, 35-V Nichicon PL Series

3. The capacitor voltage rating must be at least 1.5 times greater than the output voltage, and often much higher voltage ratings are required to satisfy the low ESR requirements required for low output ripple voltage.

For a 20-V output, a capacitor rating of at least 30 V is required. In this example, either a 35-V or 50-V capacitor can work. A 35-V rating was chosen, although a 50-V rating can also be used if a lower output ripple voltage is required.

Other manufacturers or other types of capacitors can also be used, provided the capacitor specifications (especially the 100-kHz ESR) closely match the types listed in Table 9-6. Refer to the capacitor manufacturers data sheet for this information.

## 9.2.2.2.4 Feedforward Capacitor (C<sub>FF</sub>)

See Table 9-6.

For output voltages greater than approximately 10 V, an additional capacitor is required. The compensation capacitor is typically between 100 pF and 33 nF, and is wired in parallel with the output voltage setting resistor, R . It provides additional stability for high output voltages, low input or output voltages, or very low ESR output capacitors, such as solid tantalum capacitors. Calculate the value for $C _ { F F }$ with Equation 10:

$$
C _ { F F } = \frac { 1 } { ( 3 1 ) \left( 1 0 ^ { 3 } \right) ( R _ { 2 } ) }\tag{10}
$$

This capacitor type can be ceramic, plastic, silver mica, and so forth. Because of the unstable characteristics of ceramic capacitors made with Z5U material, TI does not recommend them.

Table 9-6 contains feedforward capacitor values for various output voltages. In this example, a 560-pF capacitor is required.

Table 9-6. Output Capacitor and Feedforward Capacitor Selection Table
<table><tr><td rowspan=2 colspan=1>OUTPUTVOLTAGE(V)</td><td rowspan=1 colspan=3>THROUGH-HOLE OUTPUT CAPACITOR</td><td rowspan=1 colspan=3>SURFACE-MOUNT OUTPUT CAPACITOR</td></tr><tr><td rowspan=1 colspan=1>PANASONICHFQ SERIES(μF/V)</td><td rowspan=1 colspan=1>NICHICON PLSERIES(μF/V)</td><td rowspan=1 colspan=1>FEEDFORWARDCAPACITOR</td><td rowspan=1 colspan=1>AVX TPSSERIES(μF/V)</td><td rowspan=1 colspan=1>SPRAGUE595D SERIES(μF/V)</td><td rowspan=1 colspan=1>FEEDFORWARDCAPACITOR</td></tr><tr><td rowspan=1 colspan=1>2</td><td rowspan=1 colspan=1>820/35</td><td rowspan=1 colspan=1>820/35</td><td rowspan=1 colspan=1>33 nF</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>470/4</td><td rowspan=1 colspan=1>33 nF</td></tr><tr><td rowspan=1 colspan=1>4</td><td rowspan=1 colspan=1>560/35</td><td rowspan=1 colspan=1>470/35</td><td rowspan=1 colspan=1>10 nF</td><td rowspan=1 colspan=1>330/6.3</td><td rowspan=1 colspan=1>390/6.3</td><td rowspan=1 colspan=1>10 nF</td></tr><tr><td rowspan=1 colspan=1>6</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>470/25</td><td rowspan=1 colspan=1>3.3 nF</td><td rowspan=1 colspan=1>220/10</td><td rowspan=1 colspan=1>330/10</td><td rowspan=1 colspan=1>3.3 nF</td></tr><tr><td rowspan=1 colspan=1>9</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>1.5 nF</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>180/16</td><td rowspan=1 colspan=1>1.5 nF</td></tr><tr><td rowspan=1 colspan=1>12</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>330/25</td><td rowspan=1 colspan=1>1nF</td><td rowspan=1 colspan=1>100/16</td><td rowspan=1 colspan=1>180/16</td><td rowspan=1 colspan=1>1nF</td></tr><tr><td rowspan=1 colspan=1>15</td><td rowspan=1 colspan=1>220/35</td><td rowspan=1 colspan=1>220/35</td><td rowspan=1 colspan=1>680 pF</td><td rowspan=1 colspan=1>68/20</td><td rowspan=1 colspan=1>120/20</td><td rowspan=1 colspan=1>680 pF</td></tr><tr><td rowspan=1 colspan=1>24</td><td rowspan=1 colspan=1>220/35</td><td rowspan=1 colspan=1>150/35</td><td rowspan=1 colspan=1>560 pF</td><td rowspan=1 colspan=1>33/25</td><td rowspan=1 colspan=1>33/25</td><td rowspan=1 colspan=1>220 pF</td></tr><tr><td rowspan=1 colspan=1>28</td><td rowspan=1 colspan=1>100/50</td><td rowspan=1 colspan=1>100/50</td><td rowspan=1 colspan=1>390 pF</td><td rowspan=1 colspan=1>10/35</td><td rowspan=1 colspan=1>15/50</td><td rowspan=1 colspan=1>220 pF</td></tr></table>

## 9.2.2.2.5 Catch Diode Selection (D1)

1. The catch diode current rating must be at least 1.3 times greater than the maximum load current. Also, if the power supply design must withstand a continuous output short, the diode must have a current rating equal to the maximum current limit of the LM2596. The most stressful condition for this diode is an overload or shorted output condition. See Table 9-4. Schottky diodes provide the best performance, and in this example, a 5-A, 40-V, 1N5825 Schottky diode can be a good choice. The 5-A diode rating is more than adequate and will not be overstressed even for a shorted output.

2. The reverse voltage rating of the diode must be at least 1.25 times the maximum input voltage.

3. This diode must be fast (short reverse recovery time) and must be placed close to the LM2596 using short leads and short-printed circuit traces. Because of their fast switching speed and low forward voltage drop, Schottky diodes provide the best performance and efficiency, and must be the first choice, especially in low output voltage applications. Ultra-fast recovery or high-efficiency rectifiers are also good choices, but some types with an abrupt turnoff characteristic can cause instability or EMl problems. Ultra-fast recovery diodes typically have reverse recovery times of 50 ns or less. Rectifiers such as the 1N4001 series must not be used because they are too slow.

## 9.2.2.2.6 Input Capacitor (C<sub>IN</sub>)

A low ESR aluminum or tantalum bypass capacitor is required between the input pin and ground to prevent large voltage transients from appearing at the input. In addition, the RMS current rating of the input capacitor must be selected to be at least ½ the DC load current. The capacitor manufacturers data sheet must be checked to assure that this current rating is not exceeded. Figure 9-1 shows typical RMS current ratings for several different aluminum electrolytic capacitor values.

This capacitor must be placed close to the IC using short leads and the voltage rating must be approximately 1.5 times the maximum input voltage.

If solid tantalum input capacitors are used, TI recommends that they be surge current tested by the manufacturer.

Use caution when using a high dielectric constant ceramic capacitor for input bypassing, because it can cause severe ringing at the V<sub>IN</sub> pin.

The important parameters for the input capacitor are the input voltage rating and the RMS current rating. With a nominal input voltage of 28 V, an aluminum electrolytic aluminum electrolytic capacitor with a voltage rating greater than 42 V (1.5 × V ) is required. Because the the next higher capacitor voltage rating is 50 V, a 50-V capacitor must be used. The capacitor voltage rating of $( 1 . 5 \times \mathsf { V } _ { \mathsf { I N } } )$ is a conservative guideline, and can be modified somewhat if desired.

The RMS current rating requirement for the input capacitor of a buck regulator is approximately ½ the DC load current. In this example, with a 3-A load, a capacitor with a RMS current rating of at least 1.5 A is required.

A: Output Voltage, 100 mV/div. (AC)

Figure 9-1 can be used to select an appropriate input capacitor. From the curves, locate the 50-V line and note which capacitor values have RMS current ratings greater than 1.5 A. Either a 470 μF or 680 μF, 50-V capacitor can be used.

For a through hole design, a 680-μF, 50-V electrolytic capacitor (Panasonic HFQ series or Nichicon PL series or equivalent) can be adequate. Other types or other manufacturers' capacitors can be used provided the RMS ripple current ratings are adequate.

For surface mount designs, solid tantalum capacitors can be used, but exercise caution with regard to the capacitor surge current rating (see Section 9.1.1 in this data sheet). The TPS series available from AVX, and the 593D series from Sprague are both surge current tested.

## 9.2.2.3 Application Curves

![](images/1635e00118c1e6543d43b559fb0875d801490c2e1dcf58808d07478b42a3da6b.jpg)

![](images/770b3062526d889a06073bff2f643d9b030a27c67c81736accd3d521d9936c12.jpg)  
Discontinuous Mode Switching Waveforms $\mathsf { V } _ { \mathsf { I N } } = 2 0 \mathsf { V } , \mathsf { V } _ { \mathsf { O U T } } =$  
Load Transient Response for Discontinuous Mode $\mathsf { V } _ { \mathsf { I N } } = 2 0 \mathsf { V } ,$  
$5 \vee , \mathsf { I } _ { \mathsf { L O A D } } = 5 0 0 \mathsf { m A L } = 1 0 \mathsf { \mu H } , \mathsf { C } _ { \mathsf { O U T } } = 3 3 0 \mathsf { \mu F } , \mathsf { C } _ { \mathsf { O U T } } \mathsf { E S R } =$ 45 mΩ

A: Output Pin Voltage, 10 V/div.

B: Inductor Current 0.5 A/div.

C: Output Ripple Voltage, 100 mV/div.

B: 500-mA to 2-A Load Pulse

Figure 9-15. Horizontal Time Base: 200 μs/div

Figure 9-14. Horizontal Time Base: 2 μs/div

## 9.3 Power Supply Recommendations

The LM2596 is designed to operate from an input voltage supply up to 40 V. This input supply must be wel regulated and able to withstand maximum input current and maintain a stable voltage.

## 9.4 Layout

## 9.4.1 Layout Guidelines

As in any switching regulator, layout is very important. Rapidly switching currents associated with wiring inductance can generate voltage transients which can cause problems. For minimal inductance and ground loops, the wires indicated by heavy lines must be wide printed-circuit traces and must be kept as short as possible. For best results, external components must be placed as close to the switcher lC as possible using ground plane construction or single point grounding

If open core inductors are used, take special care selecting the location and positioning of this type of inductor.   
Allowing the inductor flux to intersect sensitive feedback, lC groundpath and ${ \mathsf { C } } _ { \mathsf { O U T } }$ wiring can cause problems.

When using the adjustable version, take special care selecting the location of the feedback resistors and the associated wiring. Physically place both resistors near the IC, and route the wiring away from the inductor, especially an open-core type of inductor (see Section 9.1.7 for more information).

## 9.4.2 Layout Examples

![](images/327d28637737fbc3ad8165c3c9b3dca1ac576adab4ea0d6eb9aee9cc97f3e3a4.jpg)

![](images/136fe4bb3a825750e13789f8d381a0f4bccb3e9197a444fb469db0459fddf195.jpg)  
$\mathsf { C } _ { \mathsf { I N } } - 4 7 0 \mathsf { - } \mathsf { \mu F } _ { \mathrm { : } }$ , 50-V, Aluminum Electrolytic Panasonic, HFQ Series ${ \mathsf { C } } _ { { \mathsf { O U T } } } - 3 3 0 { \mathsf { \mathrm { - } } } { \mathsf { \mu \mathsf { F } } } ,$ 35-V, Aluminum Electrolytic Panasonic, HFQ Series D1 — 5-A, 40-V Schottky Rectifier, 1N5825 $\mathsf { L } 1 - 4 7 - \mathsf { \mu H } ,$ L39, Renco, Through Hole Thermalloy Heat Sink #7020

Figure 9-16. Typical Through-Hole PCB Layout, Fixed Output (1x Size), Double-Sided  
![](images/2b30bc3f0c1c22a453ddafcbec5408f5d0a8acdf76ea144269804a5892e17690.jpg)

![](images/804c341a87223c4450ec891b6f7e843f9b064c9f38a2c178d694539d8653f3af.jpg)  
$\mathsf { C } _ { \mathsf { I N } } - 4 7 0 \mathsf { - } \mathsf { \mu F } ,$ 50-V, Aluminum Electrolytic Panasonic, HFQ Series $\mathsf { C } _ { 0 \mathsf { U T } } \mathtt { - } 2 2 0 \mathsf { - } \mu \mathsf { F } , 3 5 \mathsf { - } \mathsf { V }$ Aluminum Electrolytic Panasonic, HFQ Series D1—5-A, 40-V Schottky Rectifier, 1N5825 L1—47-μH, L39, Renco, Through Hole $\mathsf { R } _ { 1 } { - } 1 \mathsf { k } \Omega ,$ , 1% $\mathsf { R } _ { 2 } \mathrm { - } \mathsf { U s e }$ formula in Design Procedure $\mathsf { C } _ { \mathsf { F F } } { \mathsf { - S e e } }$ Table 9-6. Thermalloy Heat Sink #7020  
Figure 9-17. Typical Through-Hole PCB Layout, Adjustable Output (1x Size), Double-Sided

## 9.4.3 Thermal Considerations

The LM2596 is available in two packages: a 5-pin TO-220 (T) and a 5-pin surface mount TO-263 (S).

The TO-220 package requires a heat sink under most conditions. The size of the heat sink depends on the input voltage, the output voltage, the load current and the ambient temperature. Figure 9-18 shows the LM2596T junction temperature rises above ambient temperature for a 3-A load and different input and output voltages. The data for these curves was taken with the LM2596T (TO-220 package) operating as a buck switching regulator in an ambient temperature of $\boldsymbol { 2 5 ^ { \circ } \mathrm { C } }$ (still air). These temperature rise numbers are all approximate and there are many factors that can affect these temperatures. Higher ambient temperatures require more heat sinking.

The TO-263 surface mount package tab is designed to be soldered to the copper on a printed-circuit board (PCB). The copper and the board are the heat sink for this package and the other heat producing components, such as the catch diode and inductor. The PCB copper area that the package is soldered to must be at least 0.4 in<sup>2</sup>, and ideally must have two or more square inches of 2-oz. (0.0028 in.) copper. Additional copper area improves the thermal characteristics, but with copper areas greater than approximately $6 \ \mathsf { i n } ^ { 2 } .$ , only small improvements in heat dissipation are realized. If further thermal improvements are required, TI recommends double-sided, multilayer PCB with large copper areas and airflow.

Figure 9-19 shows the LM2596S (TO-263 package) junction temperature rise above ambient temperature with a 2-A load for various input and output voltages. This data was taken with the circuit operating as a buck switching regulator with all components mounted on a PCB to simulate the junction temperature under actual operating conditions. This curve can be used for a quick check for the approximate junction temperature for various conditions, but be aware that there are many factors that can affect the junction temperature. When load currents higher than 2 A are used, double-sided or multilayer PCB with large copper areas or airflow can be required, especially for high ambient temperatures and high output voltages.

For the best thermal performance, wide copper traces and generous amounts of PCB copper must be used in the board layout. (One exception to this is the output (switch) pin, which must not have large areas of copper.) Large areas of copper provide the best transfer of heat (lower thermal resistance) to the surrounding air, and moving air lowers the thermal resistance even further.

Package thermal resistance and junction temperature rise numbers are all approximate, and there are many factors that will affect these numbers. Some of these factors include board size, shape, thickness, position, location, and even board temperature. Other factors are trace width, total printed-circuit copper area, copper thickness, single- or double-sided multilayer board, and the amount of solder on the board. The effectiveness of the PCB to dissipate heat also depends on the size, quantity, and spacing of other components on the board, as well as whether the surrounding air is still or moving. Furthermore, some of these components such as the catch diode will add heat to the PCB and the heat can vary as the input voltage changes. For the inductor, depending on the physical size, type of core material, and the DC resistance, it can either act as a heat sink taking heat away from the board, or it can add heat to the board.

![](images/94d7ef7231ff29945d59f9b7568f1a09ea8a3ca7c6db57165b269959efe5d45d.jpg)  
CIRCUIT DATA FOR TEMPERATURE RISE CURVE TO-220 PACKAGE (T)

<table><tr><td rowspan=1 colspan=1>Capacitors</td><td rowspan=1 colspan=1>Through-hole electrolytic</td></tr><tr><td rowspan=1 colspan=1>Inductor</td><td rowspan=1 colspan=1>Through-hole, Renco</td></tr><tr><td rowspan=1 colspan=1>Diode</td><td rowspan=1 colspan=1>Through-hole, 5-A 40-V, Schottky</td></tr><tr><td rowspan=1 colspan=1>PCB</td><td rowspan=1 colspan=1>3-square inch, single-sided, 2-oz. copper (0.0028&quot;)</td></tr></table>

Figure 9-18. Junction Temperature Rise, TO-220  
![](images/d4883b1bf9d89de57dc5c52624c8c862ac64e7e5d58c08c72dde1f6920e2f396.jpg)

<table><tr><td rowspan=1 colspan=2>CIRCUIT DATA FOR TEMPERATURE RISE CURVE TO-263 PACKAGE (S)</td></tr><tr><td rowspan=1 colspan=1>Capacitors</td><td rowspan=1 colspan=1>Surface-mount tantalum, molded D size</td></tr><tr><td rowspan=1 colspan=1>Inductor</td><td rowspan=1 colspan=1>Surface-mount, Pulse Engineering, 68 μH</td></tr><tr><td rowspan=1 colspan=1>Diode</td><td rowspan=1 colspan=1>Surface-mount, 5-A 40-V, Schottky</td></tr><tr><td rowspan=1 colspan=1>PCB</td><td rowspan=1 colspan=1>9-square inch, single-sided, 2-oz. copper (0.0028&quot;)</td></tr></table>

Figure 9-19. Junction Temperature Rise, TO-263

## 10 Device and Documentation Support

## 10.1 Device Support

## 10.1.1 Third-Party Products Disclaimer

TI'S PUBLICATION OF INFORMATION REGARDING THIRD-PARTY PRODUCTS OR SERVICES DOES NOT CONSTITUTE AN ENDORSEMENT REGARDING THE SUITABILITY OF SUCH PRODUCTS OR SERVICES OR A WARRANTY, REPRESENTATION OR ENDORSEMENT OF SUCH PRODUCTS OR SERVICES, EITHER ALONE OR IN COMBINATION WITH ANY TI PRODUCT OR SERVICE.

## 10.1.2 Development Support

## 10.1.2.1 Custom Design with WEBENCH® Tools

Click here to create a custom design using the LM2596 device with the WEBENCH Power Designer.

1. Start by entering your V<sub>IN</sub>, V<sub>OUT</sub> and I<sub>OUT</sub> requirements.

2. Optimize your design for key parameters like efficiency, footprint and cost using the optimizer dial and compare this design with other possible solutions from Texas Instruments.

3. WEBENCH Power Designer provides you with a customized schematic along with a list of materials with real time pricing and component availability.

4. In most cases, you will also be able to:

• Run electrical simulations to see important waveforms and circuit performance,

• Run thermal simulations to understand the thermal performance of your board,

• Export your customized schematic and layout into popular CAD formats,

• Print PDF reports for the design, and share your design with colleagues.

5. Get more information about WEBENCH tools at www.ti.com/webench.

## 10.2 Receiving Notification of Documentation Updates

To receive notification of documentation updates, navigate to the device product folder on ti.com. Click on Subscribe to updates to register and receive a weekly digest of any product information that has changed. For change details, review the revision history included in any revised document.

## 10.3 Support Resources

TI E2E™ support forums are an engineer's go-to source for fast, verified answers and design help — straight from the experts. Search existing answers or ask your own question to get the quick design help you need.

Linked content is provided "AS IS" by the respective contributors. They do not constitute TI specifications and do not necessarily reflect TI's views; see TI's Terms of Use.

## 10.4 Trademarks

TI E2E™ is a trademark of Texas Instruments.

WEBENCH® and SIMPLE SWITCHER® are registered trademarks of Texas Instruments.

All trademarks are the property of their respective owners.

## 10.5 Electrostatic Discharge Caution

![](images/8079aa9c968630ac1ff50a532907daa71516b0e5fec2949a2414434ff276a2c0.jpg)

This integrated circuit can be damaged by ESD. Texas Instruments recommends that all integrated circuits be handled with appropriate precautions. Failure to observe proper handling and installation procedures can cause damage.

ESD damage can range from subtle performance degradation to complete device failure. Precision integrated circuits may be more susceptible to damage because very small parametric changes could cause the device not to meet its published specifications.

## 10.6 Glossary

TI Glossary This glossary lists and explains terms, acronyms, and definitions.

## 11 Mechanical, Packaging, and Orderable Information

The following pages include mechanical, packaging, and orderable information. This information is the most current data available for the designated devices. This data is subject to change without notice and revision of this document. For browser-based versions of this data sheet, refer to the left-hand navigation.

## PACKAGING INFORMATION

<table><tr><td>Orderable part number</td><td>Status (1)</td><td>Material type (2)</td><td>Package | Pins</td><td>Package qty | Carrier</td><td>RoHS (3)</td><td>Lead finish/ Ball material (4)</td><td>MSL rating/ Peak reflow (5)</td><td>Op temp (°C)</td><td>Part marking (6)</td></tr><tr><td>LM2596S-12/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -12 P+</td></tr><tr><td>LM2596S-12/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -12 P+</td></tr><tr><td>LM2596S-3.3/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -3.3 P+</td></tr><tr><td>LM2596S-3.3/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -3.3 P+</td></tr><tr><td>LM2596S-5.0/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -5.0 P+</td></tr><tr><td>LM2596S-5.0/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -5.0 P+</td></tr><tr><td>LM2596S-ADJ/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -ADJ P+</td></tr><tr><td>LM2596S-ADJ/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>45 | TUBE</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -ADJ P+</td></tr><tr><td>LM2596SX-12/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -12 P+</td></tr><tr><td>LM2596SX-12/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -12 P+</td></tr><tr><td>LM2596SX-3.3/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5 DDPAK/</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -3.3 P+</td></tr><tr><td>LM2596SX-3.3/NOPB.B</td><td>Active</td><td>Production</td><td>TO-263 (KTT) | 5 DDPAK/</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -3.3 P+</td></tr><tr><td>LM2596SX-5.0/NOPB</td><td>Active</td><td>Production</td><td>TO-263 (KTT) | 5 DDPAK/</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -5.0 P+</td></tr><tr><td>LM2596SX-5.0/NOPB.B</td><td>Active</td><td>Production</td><td>TO-263 (KTT) | 5</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -5.0 P+</td></tr><tr><td>LM2596SX-ADJ/NOPB</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -ADJ P+</td></tr><tr><td>LM2596SX-ADJ/NOPB.B</td><td>Active</td><td>Production</td><td>DDPAK/ TO-263 (KTT) | 5</td><td>500 | LARGE T&amp;R</td><td>ROHS Exempt</td><td>SN</td><td>Level-3-245C-168 HR</td><td>-40 to 125</td><td>LM2596S -ADJ P+</td></tr><tr><td colspan="1" rowspan="2">Orderable part number</td><td colspan="1" rowspan="2">Status(1)</td><td colspan="1" rowspan="2">Material type(2)</td><td colspan="1" rowspan="2">Package | Pins</td><td colspan="1" rowspan="2">Package qty | Carrier</td><td colspan="1" rowspan="2">RoHS(3)</td><td colspan="1" rowspan="1">Lead finish/</td><td colspan="1" rowspan="2">MSL rating/Peak reflow(5)</td><td colspan="1" rowspan="2">Op temp (°C)</td><td colspan="1" rowspan="2">Part marking(6)</td></tr><tr><td colspan="1" rowspan="1">Ball material(4)</td></tr><tr><td colspan="1" rowspan="1">LM2596T-12/LF03</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-12 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-12/LF03.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-12 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-12/NOPB</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-12 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-12/NOPB.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-12 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-3.3/LF03</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-3.3 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-3.3/LF03.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-3.3 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-3.3/NOPB</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-3.3 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-3.3/NOPB.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-3.3 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-5.0/LF03</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-5.0 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-5.0/LF03.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-5.0 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-5.0/NOPB</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-5.0 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-5.0/NOPB.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-5.0 P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-ADJ/LF02</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NEB) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-ADJ P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-ADJ/LF02.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NEB) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-ADJ P+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-ADJ/NOPB</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-ADJP+</td></tr><tr><td colspan="1" rowspan="1">LM2596T-ADJ/NOPB.B</td><td colspan="1" rowspan="1">Active</td><td colspan="1" rowspan="1">Production</td><td colspan="1" rowspan="1">TO-220 (NDH) | 5</td><td colspan="1" rowspan="1">45 | TUBE</td><td colspan="1" rowspan="1">Yes</td><td colspan="1" rowspan="1">SN</td><td colspan="1" rowspan="1">Level-1-NA-UNLIM</td><td colspan="1" rowspan="1">-40 to 125</td><td colspan="1" rowspan="1">LM2596T-ADJ P+</td></tr></table>

<sup>(1)</sup> Status: For more details on status, see our product life cycle.

<sup>(2)</sup> Material type: When designated, preproduction parts are prototypes/experimental devices, and are not yet approved or released for full production. Testing and final process, including without limitation quality assurance, reliability performance testing, and/or process qualification, may not yet be complete, and this item is subject to further changes or possible discontinuation. If available for ordering, purchases will be subject to an additional waiver at checkout, and are intended for early internal evaluation purposes only. These items are sold without warranties of any kind.

<sup>(3)</sup> RoHS values: Yes, No, RoHS Exempt. See the TI RoHS Statement for additional information and value definition.

<sup>(4)</sup> Lead finish/Ball material: Parts may have multiple material finish options. Finish options are separated by a vertical ruled line. Lead finish/Ball material values may wrap to two lines if the finish value exceeds the maximum column width.

<sup>(5)</sup> MSL rating/Peak reflow: The moisture sensitivity level ratings and peak solder (reflow) temperatures. In the event that a part has multiple moisture sensitivity ratings, only the lowest level per JEDEC standards is shown.   
Refer to the shipping label for the actual reflow temperature that will be used to mount the part to the printed circuit board.

<sup>(6)</sup> Part marking: There may be an additional marking, which relates to the logo, the lot trace code information, or the environmental category of the part.

Multiple part markings will be inside parentheses. Only one part marking contained in parentheses and separated by a "\~" will appear on a part. If a line is indented then it is a continuation of the previous line and the two combined represent the entire part marking for that device.

Important Information and Disclaimer:The information provided on this page represents TI's knowledge and belief as of the date that it is provided. TI bases its knowledge and belief on information provided by third parties, and makes no representation or warranty as to the accuracy of such information. Efforts are underway to better integrate information from third parties. TI has taken and continues to take reasonable steps to provide representative and accurate information but may not have conducted destructive testing or chemical analysis on incoming materials and chemicals. TI and TI suppliers consider certain information to be proprietary, and thus CAS numbers

In no event shall TI's liability arising out of such information exceed the total purchase price of the TI part(s) at issue in this document sold by TI to Customer on an annual basis.

TAPE AND REEL INFORMATION  
![](images/f16924350671a7cc01e658663b0e1eacc8b056c6277bfde5a2d5ae4776bff3c2.jpg)

![](images/757ced95882c01ef9389dee5d4497e55b0eb6cd9002a0820677e0f53b9545bd8.jpg)

<table><tr><td rowspan=1 colspan=1>A0</td><td rowspan=1 colspan=1>Dimension designed to accommodate the component width</td></tr><tr><td rowspan=1 colspan=1>B0</td><td rowspan=1 colspan=1>Dimension designed to accommodate the component length</td></tr><tr><td rowspan=1 colspan=1>K0</td><td rowspan=1 colspan=1>Dimension designed to accommodate the component thickness</td></tr><tr><td rowspan=1 colspan=1>W</td><td rowspan=1 colspan=1>Overall width of the carrier tape</td></tr><tr><td rowspan=1 colspan=1>P1</td><td rowspan=1 colspan=1>Pitch between successive cavity centers</td></tr></table>

Reel Width (W1)  
QUADRANT ASSIGNMENTS FOR PIN 1 ORIENTATION IN TAPE  
![](images/e6bb1b7beccf61663d8abccf1e3088a45f471d2bd898b6258eaad2a33ce6fc80.jpg)

\*All dimensions are nomina
<table><tr><td rowspan=1 colspan=1>Device</td><td rowspan=1 colspan=1>PackageType</td><td rowspan=1 colspan=1>PackageDrawing</td><td rowspan=1 colspan=1>Pins</td><td rowspan=1 colspan=1>SPQ</td><td rowspan=1 colspan=1>ReelDiameter(mm)</td><td rowspan=1 colspan=1>ReelWidthW1 (mm)</td><td rowspan=1 colspan=1>A0(mm)</td><td rowspan=1 colspan=1>B0(mm)</td><td rowspan=1 colspan=1>K0(mm)</td><td rowspan=1 colspan=1>P1(mm)</td><td rowspan=1 colspan=1>W(mm)</td><td rowspan=1 colspan=1>Pin1Quadrant</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-12/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>330.0</td><td rowspan=1 colspan=1>24.4</td><td rowspan=1 colspan=1>10.75</td><td rowspan=1 colspan=1>14.85</td><td rowspan=1 colspan=1>5.0</td><td rowspan=1 colspan=1>16.0</td><td rowspan=1 colspan=1>24.0</td><td rowspan=1 colspan=1>Q2</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-3.3/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>330.0</td><td rowspan=1 colspan=1>24.4</td><td rowspan=1 colspan=1>10.75</td><td rowspan=1 colspan=1>14.85</td><td rowspan=1 colspan=1>5.0</td><td rowspan=1 colspan=1>16.0</td><td rowspan=1 colspan=1>24.0</td><td rowspan=1 colspan=1>Q2</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-5.0/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>330.0</td><td rowspan=1 colspan=1>24.4</td><td rowspan=1 colspan=1>10.75</td><td rowspan=1 colspan=1>14.85</td><td rowspan=1 colspan=1>5.0</td><td rowspan=1 colspan=1>16.0</td><td rowspan=1 colspan=1>24.0</td><td rowspan=1 colspan=1>Q2</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-ADJ/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>330.0</td><td rowspan=1 colspan=1>24.4</td><td rowspan=1 colspan=1>10.75</td><td rowspan=1 colspan=1>14.85</td><td rowspan=1 colspan=1>5.0</td><td rowspan=1 colspan=1>16.0</td><td rowspan=1 colspan=1>24.0</td><td rowspan=1 colspan=1>Q2</td></tr></table>

![](images/2db3aa0a12819b77ccb7a8c48a2a244dd9f2b664ecfd61c3059c21f9ec4d7759.jpg)

\*All dimensions are nomina
<table><tr><td rowspan=1 colspan=1>Device</td><td rowspan=1 colspan=1>Package Type</td><td rowspan=1 colspan=1>Package Drawing</td><td rowspan=1 colspan=1>Pins</td><td rowspan=1 colspan=1>SPQ</td><td rowspan=1 colspan=1>Length (mm)</td><td rowspan=1 colspan=1>Width (mm)</td><td rowspan=1 colspan=1>Height (mm)</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-12/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>45.0</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-3.3/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>45.0</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-5.0/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>45.0</td></tr><tr><td rowspan=1 colspan=1>LM2596SX-ADJ/NOPB</td><td rowspan=1 colspan=1>DDPAK/TO-263</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>500</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>356.0</td><td rowspan=1 colspan=1>45.0</td></tr></table>

TUBE  
![](images/0d70fc74f9787c77301a7ec253f203dc41e962c26d0d54c6adae17776808e310.jpg)

B - Alignment groove width

\*All dimensions are nomina
<table><tr><td rowspan=1 colspan=1>Device</td><td rowspan=1 colspan=1>Package Name</td><td rowspan=1 colspan=1>Package Type</td><td rowspan=1 colspan=1>Pins</td><td rowspan=1 colspan=1>SPQ</td><td rowspan=1 colspan=1>L (mm)</td><td rowspan=1 colspan=1>W (mm)</td><td rowspan=1 colspan=1>T (μm)</td><td rowspan=1 colspan=1>B (mm)</td></tr><tr><td rowspan=1 colspan=1>LM2596S-12/NOPB</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-12/NOPB.B</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-3.3/NOPB</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-3.3/NOPB.B</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-5.0/NOPB</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-5.0/NOPB.B</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-ADJ/NOPB</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596S-ADJ/NOPB.B</td><td rowspan=1 colspan=1>KTT</td><td rowspan=1 colspan=1>TO-263</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>25</td><td rowspan=1 colspan=1>8204.2</td><td rowspan=1 colspan=1>9.19</td></tr><tr><td rowspan=1 colspan=1>LM2596T-12/LF03</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-12/LF03.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-12/NOPB</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-12/NOPB.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-3.3/LF03</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-3.3/LF03.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-3.3/NOPB</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-3.3/NOPB.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-5.0/LF03</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-5.0/LF03.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-5.0/NOPB</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-5.0/NOPB.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-ADJ/LF02</td><td rowspan=1 colspan=1>NEB</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-ADJ/LF02.B</td><td rowspan=1 colspan=1>NEB</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-ADJ/NOPB</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr><tr><td rowspan=1 colspan=1>LM2596T-ADJ/NOPB.B</td><td rowspan=1 colspan=1>NDH</td><td rowspan=1 colspan=1>TO-220</td><td rowspan=1 colspan=1>5</td><td rowspan=1 colspan=1>45</td><td rowspan=1 colspan=1>502</td><td rowspan=1 colspan=1>30</td><td rowspan=1 colspan=1>30048.2</td><td rowspan=1 colspan=1>10.74</td></tr></table>

![](images/d9d6faa038f15eb4589b0ba6d83568046229cfd80ad946e7d901a4c16294186c.jpg)

![](images/f094f83c25dbb44db619c48881e2d4be1245571008614d64cedbb92a24f3a72c.jpg)

![](images/ed2623eb9a0b160d072c98e14b8f2bebbe77918f22a4de35e2a1744579ad5e49.jpg)

![](images/64e46a691b8e7dbb9ee8cf1006c0d9b5f6fb394ccd3ce4da04b17301f3895d09.jpg)