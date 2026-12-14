/* NOT APPLIED any more (see fix() below): the courses saved online now hold the content sheets' videos.
 * InGage EduTech – course videos from the content team's Google Sheets (December 2026) that are not yet in the courses
 * saved online (Admin → Courses, server collection site_courses):
 *   6  Cyber Security Essentials ........ Module 1 + 2 recorded lessons (M01-…, M02-…, practicals PT01–04, capstones
 *                                          CP01–04, the M02 final MCQ); the course's later modules (wireless … incident
 *                                          response) stay after them, and the two new M03 wireless videos open that module
 *   16 IoT & Sensor Integration (ESP32) . new modules 1–2 (PPT videos, Tinkercad projects P1–P6, C1, MCQs); modules 3+ stay
 * (IT Network System Administrator, Game Development, Information Network Cabling and IoT Applications ESP32 already
 * have every video from the sheets online, so they are not touched here.)
 *
 * How it applies: when the course list is built and again each time the online copy is loaded, a course whose lessons
 * contain fewer than half of these videos gets them. Once an admin opens the course in Admin → Courses and saves it,
 * the online copy has the videos and this file stops changing it – edits made in Admin always win after that.
 * Every file name was checked on S3. Lesson rows: [S3 file name, title, duration]; module rows: [title, lessons, MCQs]
 * with MCQs as [question, [A, B, C, D], index of the right answer] (or "old1" = the MCQs of the course's old module 1).
 * Loaded before the portal's main script (scripts/sync-lms.mjs wires it in).
 */
(function (w) {
  'use strict';
  var D = {
  cyber: {
    base: "https://ingage-lms.s3.ap-south-1.amazonaws.com/Cyber+Security+Essentials/Videos/",
    mods: [
      ["Security foundations: digital systems, the CIA triad and threats", [
        ["M01-L01-P01_Digital_Systems_and_Security_Basics.mp4","Digital systems and security basics","10 min"],
        ["M01-L01-P02_Threats_and_Protection_Principles.pptx.mp4","Threats and protection principles","10 min"],
        ["M01-L01-P03_Industry_Applications_and_Career_Pathways.pptx.mp4","Industry applications and career pathways","11 min"],
        ["M01-L02-P01_Confidentiality.mp4","Confidentiality","10 min"],
        ["M01-L02-P02_Integrity.mp4","Integrity","10 min"],
        ["M01-L02-P03_Availability_and_Tradeoffs.pptx.mp4","Availability and tradeoffs","10 min"],
        ["M01-L03-P01_Malware_and_Ransomware.pptx.mp4","Malware and ransomware",""],
        ["M01-L03-P02_Account_Attacks_and_Social_Engineering.pptx.mp4","Account attacks and social engineering",""],
        ["M01-L03-P03_Threat_Vulnerability_and_Risk.pptx.mp4","Threat, vulnerability and risk",""],
      ], "old1"],
      ["Phishing, email authentication and threat intelligence", [
        ["M01-L04-P01_Phishing_Indicators.pptx.mp4","Phishing indicators",""],
        ["M01-L04-P02_Social_Engineering_Scenarios.pptx.mp4","Social engineering scenarios",""],
        ["M01-L04-P03_Verification_and_Reporting.pptx.mp4","Verification and reporting",""],
        ["M01-L05-P01_Email_Structure_and_Headers.pptx.mp4","Email structure and headers",""],
        ["M01-L05-P02_SPF_DKIM_and_DMARC.pptx.mp4","SPF, DKIM and DMARC",""],
        ["M01-L05-P03_Interpreting_Authentication_Evidence.pptx.mp4","Interpreting authentication evidence",""],
        ["M01-L06-P01_Indicators_and_Intelligence_Sources.pptx.mp4","Indicators and intelligence sources",""],
        ["M01-L06-P02_Domain_and_IP_Reputation.pptx.mp4","Domain and IP reputation",""],
        ["M01-L06-P03_Evidence_Correlation_and_Limitations.pptx.mp4","Evidence correlation and limitations",""],
        ["PT01_Phishing_Email_Header_Investigation.mp4","Practical: phishing email header investigation",""],
      ], []],
      ["Password attacks, MFA and least privilege", [
        ["M01-L07-P01_Password_Attack_Concepts.pptx.mp4","Password attack concepts",""],
        ["M01-L07-P02_Passphrases_and_Password_Hygiene.mp4","Passphrases and password hygiene",""],
        ["M01-L07-P03_Password_Policies_and_Safe_Testing.mp4","Password policies and safe testing",""],
        ["M01-L08-P01_Authentication_Factor.mp4","Authentication factors",""],
        ["M01-L08-P02_MFA_and_Recovery.pptx.mp4","MFA and recovery",""],
        ["M01-L08-P03_RBAC_and_Least_Privilege.mp4","RBAC and least privilege",""],
        ["PT02-P01_Password_Strength_Assessment_Guided_Demonstration.mp4","Practical: password strength assessment (guided demonstration)",""],
      ], "old2"],
      ["Credential vaults, key management and security policies", [
        ["M01-L09-P01_Credential_Vault_Concepts.mp4","Credential vault concepts",""],
        ["M01-L09-P02_Breach_Exposure_and_Response.pptx-12_5_2026, 1_41\u202fPM.mp4","Breach exposure and response",""],
        ["M01-L09-P03_Key_Lifecycle_and_Safe_Storage_Revised.mp4","Key lifecycle and safe storage",""],
        ["M01-L10-P01_Security_Policies.pptx.mp4","Security policies",""],
        ["M01-L10-P02_Responsible_Conduct_and_Authorization.pptx.mp4","Responsible conduct and authorization",""],
        ["M01-L10-P03_Personal_and_Organizational_Best_Practices.pptx.mp4","Personal and organizational best practices",""],
      ], []],
      ["Capstone projects: identity, phishing and credentials", [
        ["CP01_AI-Assisted Phishing Detection and Threat Intelligence Analysis.mp4","Capstone: AI-assisted phishing detection and threat intelligence analysis",""],
        ["CP02_Secure Credential Vault and Cryptographic Key Management..mp4","Capstone: secure credential vault and cryptographic key management",""],
      ], []],
      ["Networks, OSI layers and the TCP/IP stack", [
        ["M02-L01-P01_Network_Purpose_and_Types.pptx.mp4","Network purpose and types",""],
        ["M02-L01-P02_Data_Communication.pptx.mp4","Data communication",""],
        ["M02-L01-P03_Network_Security_Boundaries.pptx.mp4","Network security boundaries",""],
        ["M02-L02-P01_OSI_Layers.pptx.mp4","OSI layers",""],
        ["M02-L02-P02_TCP_IP_Stack.pptx.mp4","TCP/IP stack",""],
        ["M02-L02-P03_Encapsulation_and_Troubleshooting.mp4","Encapsulation and troubleshooting",""],
      ], [["Which concept is described by this statement? A wireless LAN uses radio access rather than a cable to each client.",["WLAN","LAN","Client-server","Security scope"],0],
        ["Which concept is described by this statement? Several independent controls reduce reliance on one barrier.",["Default deny","Defense in depth","Boundary","Trust zone"],1],
        ["Which concept is described by this statement? Layer six describes representation and transformation of data.",["Transport","Presentation","Network","Physical and data link"],1],
        ["Which concept is described by this statement? Each relevant layer adds control information to data.",["Decapsulation","Hop behavior","Encapsulation","MTU"],2]]],
      ["Network devices, topologies and IPv4 subnetting", [
        ["M02-L03-P01_Hubs_Switches_and_Routers.mp4","Hubs, switches and routers",""],
        ["M02-L03-P02_Physical_and_Logical_Topologies.mp4","Physical and logical topologies",""],
        ["M02-L03-P03_Secure_Topology_Design.pptx.mp4","Secure topology design",""],
        ["M02-L04-P01_IPv4_Addressing.mp4","IPv4 addressing",""],
        ["M02-L04-P02_Subnet_Masks_and_CIDR.pptx.mp4","Subnet masks and CIDR",""],
        ["M02-L04-P03_Host_Ranges_and_Subnet_Planning.pptx.mp4","Host ranges and subnet planning",""],
        ["PT03_IP_Subnet_Calculation.mp4","Practical: IP subnet calculation",""],
      ], [["Which concept is described by this statement? Device functions do not automatically implement a complete security policy.",["Switch","Router","Security role","Hub"],2],
        ["Which concept is described by this statement? Group systems by trust and required communication.",["Zone design","Validation","Management network","Controlled pathways"],0],
        ["Which concept is described by this statement? An IPv4 address is 32 bits displayed as four decimal octets.",["Special addresses","IPv4 format","Network and host","Private addressing"],1],
        ["Which concept is described by this statement? Variable-length subnet masks allocate different block sizes in one address space.",["Overlap prevention","Host sizing","VLSM","Worked range"],2]]],
      ["DHCP, DNS, NAT and routing", [
        ["M02-L05-P01_DHCP_Leases.pptx.mp4","DHCP leases",""],
        ["M02-L05-P02_DNS_Resolution.pptx.mp4","DNS resolution",""],
        ["M02-L05-P03_NAT_and_Security_Implications.pptx.mp4","NAT and security implications",""],
        ["M02-L06-P01_Routing_Tables.pptx.mp4","Routing tables",""],
        ["M02-L06-P02_Static_Routes.pptx.mp4","Static routes",""],
        ["M02-L06-P03_Dynamic_Routing_Concepts.pptx.mp4","Dynamic routing concepts",""],
      ], [["Which concept is described by this statement? Discover, Offer, Request and Acknowledge describe common initial DHCPv4 allocation.",["DHCP","DORA","Lease","Scope and reservation"],1],
        ["Which concept is described by this statement? Static NAT maps addresses consistently; port forwarding exposes selected services.",["Static translation","State mapping","Troubleshooting","NAT"],0],
        ["Which concept is described by this statement? Forwarding selects the most specific matching prefix.",["Diagnosis","Longest prefix match","Default route","Routing table"],1],
        ["Which concept is described by this statement? Convergence is the process of reaching consistent forwarding information after change.",["Dynamic routing","Convergence","Link state","Security considerations"],1]]],
      ["VLANs, segmentation and VPNs", [
        ["M02-L07-P01_VLAN_Concepts.pptx.mp4","VLAN concepts",""],
        ["M02-L07-P02_Trunking_and_Inter_VLAN_Routing.pptx.mp4","Trunking and inter-VLAN routing",""],
        ["M02-L07-P03_Segmentation_and_Isolation.pptx.mp4","Segmentation and isolation",""],
        ["M02-L08-P01_VPN_Concepts.pptx.mp4","VPN concepts",""],
        ["M02-L08-P02_Tunneling_and_Authentication.pptx.mp4","Tunneling and authentication",""],
        ["M02-L08-P03_Remote_and_Site_to_Site_Use_Cases.pptx.mp4","Remote and site-to-site use cases",""],
        ["PT04_Network_Topology_Design.mp4","Practical: network topology design",""],
      ], [["Which concept is described by this statement? A VLAN commonly corresponds to a separate IP subnet.",["Access port","IP subnet relationship","Security boundary","Broadcast separation"],1],
        ["Which concept is described by this statement? Segmentation divides a network into manageable security zones.",["East-west traffic","Segmentation","Microsegmentation","Validation"],1],
        ["Which concept is described by this statement? Split tunnel sends selected routes through the VPN; full tunnel directs more or all default traffic through it.",["Split and full tunnel","Site-to-site","Confidentiality and integrity","Limitations"],0],
        ["Which concept is described by this statement? Individual users need authenticated access from changing locations.",["Availability","Access scope","Remote worker","Acceptance testing"],2]]],
      ["Firewalls, ACLs and network access control", [
        ["M02-L09-P01_Firewall_Types.pptx.mp4","Firewall types",""],
        ["M02-L09-P02_Rule_Order_and_Traffic_Decisions.pptx.mp4","Rule order and traffic decisions",""],
        ["M02-L09-P03_Rule_Testing_and_Logging.pptx.mp4","Rule testing and logging",""],
        ["M02-L10-P01_ACL_Concepts.pptx.mp4","ACL concepts",""],
        ["M02-L10-P02_Least_Privilege_and_NAC.pptx.mp4","Least privilege and NAC",""],
        ["M02-L10-P03_Policy_Validation_and_Troubleshooting.pptx.mp4","Policy validation and troubleshooting",""],
      ], [["Which concept is described by this statement? Inspection depth, performance, visibility and encrypted traffic constraints matter.",["Selection tradeoffs","Host and network firewalls","Application proxy","Stateful inspection"],0],
        ["Which concept is described by this statement? Positive tests confirm intended services remain accessible.",["Change control","Negative test","Positive test","Test matrix"],2],
        ["Which concept is described by this statement? An access control list contains rules controlling matching traffic or resource access.",["Placement","Direction","ACL","Implicit deny"],2],
        ["Which concept is described by this statement? Inspect link, VLAN, IP, routing, DNS and service behavior in order informed by symptoms.",["Policy statement","Rollback","Layered checks","Acceptance report"],2]]],
      ["Capstone projects: secure networks and firewalls", [
        ["CP03_Secure Network Design, Routing and VPN Communication.mp4","Capstone: secure network design, routing and VPN communication",""],
        ["CP04_Enterprise Firewall Configuration and Network Access Control (1).mp4","Capstone: enterprise firewall configuration and network access control",""],
      ], []],
    ],
    m03: [["M03-L01-P01_Wireless_fundamentals.pptx.mp4","Wireless fundamentals",""],["M03-L01-P02_Access_points_and_clients.pptx.mp4","Access points and clients",""]],
  },
  isi: {
    base: "https://ingage-lms.s3.ap-south-1.amazonaws.com/IoT+%26+Sensor+Integration%2C+Applications%2C+(ESP32)/Videos/",
    mods: [
      ["IoT fundamentals and system architecture", [
        ["1.1 Introduction to Internet of Things.mp4","1.1 – Introduction to IoT","27 min"],
        ["1.2 Evolution of IoT M2M to IIoT.mp4","1.2 – IoT Evolution: M2M to IIoT","29 min"],
        ["1.3 IoT Features & Enablers.mp4","1.3 – IoT Features & Enablers","28 min"],
        ["1.4 Core Components of an IoT System.mp4","1.4 – Core Components of IoT","25 min"],
        ["1.5 IoT Architecture & Data Flow.mp4","1.5 – IoT Architecture & Data Flow","27 min"],
        ["1.6 Physical & Logical Design of IoT.mp4","1.6 – Physical & Logical Design","29 min"],
        ["1.7 IoT Ecosystem & Interoperability.mp4","1.7 – IoT Ecosystem & Interoperability","29 min"],
        ["1.8 Real-World IoT Applications.mp4","1.8 – IoT Real-World Applications","29 min"],
        ["1.9 IoT Design Constraints.mp4","1.9 – IoT Design Constraints","28 min"],
        ["P1. Fundamentals of Circuit Design and Simulation Using Tinkercad.mp4","Project 1: Fundamentals of Circuit Design and Simulation Using Tinkercad","11 min"],
        ["P2. Basic Circuit Prototyping in Tinkercad.mp4","Project 2: Basic Circuit – Prototyping in Tinkercad","24 min"],
        ["P3. Smart City - IoT Based Intelligent Traffic Light Control System.mp4","Project 3: Smart City – IoT Based Intelligent Traffic Light Control System","17 min"],
      ], [["What is Internet of Things (IoT) ?",["Connected devices that sense and share data","Browsing on a phone","A pen drive","A wireless printer"],0],
        ["Which is the correct order of evolution?",["IIoT → IoT → M2M","IoT → IIoT → M2M","M2M → IoT → IIoT","IIoT → M2M → IoT"],2],
        ["Which part of an IoT system senses physical conditions such as temperature?",["Router","Sensor","Dashboard","Power bank"],1],
        ["What is the usual order of data flow in an IoT system?",["Cloud → sensor → dashboard → controller","Dashboard → network → sensor → cloud","Sensor → controller → network → cloud → dashboard","Controller → dashboard → sensor → network"],2],
        ["Which design constraint matters most for a battery-powered IoT device?",["Large screen size","Heavy casing","High colour display","Low power consumption"],3]]],
      ["Basic electronics and signal fundamentals", [
        ["2.1 Electrical Quantities_ Voltage, Current, Resistance & Power.mp4","Electrical quantities: voltage, current, resistance and power","25 min"],
        ["2.2 Ohm's Law & Basic Series_Parallel Circuits.mp4","Ohm’s Law and basic series/parallel circuit concepts","26 min"],
        ["2.3 Electronic Components in Sensor Circuits.mp4","Electronic components in sensor circuits: resistor, capacitor, diode and LED","29 min"],
        ["2.4 Transistor & MOSFET Electronic Switching.mp4","Transistor and MOSFET fundamentals for electronic switching","29 min"],
        ["2.5 Power Supplies & Grounding.mp4","Power supplies, grounding and common reference voltage","28 min"],
        ["2.6 Logic Levels and Safe interfacing.mp4","Logic levels and safe interfacing: 5 V and 3.3 V considerations","28 min"],
        ["2.7 Analog & Digital Signals.mp4","Analog and digital signals: voltage levels and signal representation","26 min"],
        ["2.8 ADC & DAC Fundamentals.mp4","ADC and DAC fundamentals: resolution and conversion concept","26 min"],
        ["2.9 PWM Fundamentals & Embedded Control.mp4","PWM fundamentals and its role in embedded control","28 min"],
        ["2.10 Noise, Grounding & Signal Conditioning.mp4","Noise, grounding and basic signal-conditioning concepts","28 min"],
        ["P4. Ultrasonic Sensor-Based Distance Measurement & Real-Time Monitoring Using Tinkercad.mp4","Project 4: Ultrasonic sensor-based distance measurement and real-time monitoring using Tinkercad","5 min"],
        ["P5. Smart Fire Detection & Alarm System.mp4","Project 5: Smart fire detection and alarm system","10 min"],
        ["P6. Light Intensity Measurement & Monitoring Using LDR.mp4","Project 6: Light Intensity Measurement and Monitoring Using LDR Sensor","7 min"],
        ["C1.Smart Home Automation and Security Monitoring System.mp4","Capstone 1: Smart Home Automation and Security Monitoring System","34 min"],
      ], [["According to Ohm’s Law (V = I × R), what is the voltage when I = 2 A and R = 5 Ω?",["10 V","7 V","2.5 V","3 V"],0],
        ["Which component is used to limit the current through an LED?",["Capacitor","Resistor","Diode","Transistor"],1],
        ["What can happen if a 5 V sensor output is connected directly to a 3.3 V controller input?",["The input pin may be damaged","The signal becomes stronger","The sensor becomes faster","Nothing at all"],0],
        ["How many levels does a 10-bit ADC have?",["256","1024","4096","10"],1],
        ["How does PWM control the brightness of an LED?",["By changing the duty cycle","By changing the LED colour","By changing the wire length","By changing the resistor value only"],0]]],
    ],
  },
  };
  w.LMS_CONTENT = D;
  function enc(s) { return encodeURIComponent(s).replace(/%20/g, '+'); }
  function lessons(base, rows, id) {
    return rows.map(function (r, j) { return { u: id + 'v' + (j + 1), ty: 'video', t: r[1], du: r[2] || '', url: base + enc(r[0]), tx: '' }; });
  }
  function mods(set, id, old) {
    return set.mods.map(function (m, k) {
      var qs = typeof m[2] == 'string' ? ((old[+m[2].slice(3) - 1] || {}).qs || []) : m[2].map(function (q) { return { q: q[0], o: q[1], a: q[2] }; });
      return { u: id + 'm' + (k + 1), t: m[0], ls: lessons(set.base, m[1], id + 'm' + (k + 1)), qs: qs };
    });
  }
  function copy(m) { return Object.assign({}, m, { ls: (m.ls || []).slice() }); }
  // true when the course already has at least half of the set's videos (then it is left as it is)
  function has(c, set) {
    var urls = {}, n = 0, all = 0;
    (c.cur || []).forEach(function (m) { (m.ls || []).forEach(function (l) { if (l.url) urls[l.url] = 1; }); });
    set.mods.forEach(function (m) { m[1].forEach(function (r) { all++; if (urls[set.base + enc(r[0])]) n++; }); });
    return n * 2 >= all;
  }
  var CAPS0 = null;
  var FIX = {
    6: function (c) {
      var old = c.cur || [], tail = old.slice(4).map(copy);
      if (tail[0] && D.cyber.m03) tail[0].ls = lessons(D.cyber.base, D.cyber.m03, 'cy3m1').concat(tail[0].ls);
      c.cur = mods(D.cyber, 'cy2', old).concat(tail);
      // capstone projects point at module numbers: old module → the new sections on the same topic (once)
      var MAP = { 1: [1, 2], 2: [3, 4], 3: [6, 7, 8, 9], 4: [10, 11], 5: [12], 6: [13], 7: [14], 8: [15], 9: [16], 10: [17] };
      if (w.CAPS && w.CAPS[6]) {
        if (!CAPS0) CAPS0 = w.CAPS[6].map(function (p) { return (p.mods || []).slice(); });
        w.CAPS[6].forEach(function (p, k) {
          var s = {}; (CAPS0[k] || []).forEach(function (n) { (MAP[n] || [n]).forEach(function (x) { s[x] = 1; }); });
          p.mods = Object.keys(s).map(Number).sort(function (a, b) { return a - b; });
        });
      }
      // capstone projects saved in Admin (c.caps) follow the content sheet's five capstone blocks: Module 1 … Module 5,
      // one block per project. On the new outline those blocks are these sections, so the project shows the right
      // modules and a learner who picks it gets the right lessons. Projects already mapped to the new outline (more
      // than one module, or a number above 5) are left as they are.
      var CMAP = { 1: [1, 2, 3, 4, 5], 2: [6, 7, 8, 9, 10, 11], 3: [12, 13], 4: [14, 15], 5: [16, 17] };
      if (Array.isArray(c.caps) && c.caps.length && c.cur.length >= 17 && c.caps.every(function (p) { return p && Array.isArray(p.mods) && p.mods.length == 1 && +p.mods[0] >= 1 && +p.mods[0] <= 5; })) {
        c.caps = c.caps.map(function (p) { return Object.assign({}, p, { mods: CMAP[+p.mods[0]].slice() }); });
      }
    },
    16: function (c) { var old = c.cur || []; c.cur = mods(D.isi, 'is2', old).concat(old.slice(2).map(copy)); },
  };
  var SET = { 6: 'cyber', 16: 'isi' };
  function fix(C) {
    // OFF since 11 Dec 2026: courses 6 and 16 are now saved online from the latest content sheets, so this older
    // outline must not replace them (its "has the videos" check cannot see the server's links, which are hidden from
    // visitors and rewritten for enrolled learners). The data above is kept for reference only.
    if (!w.LMS_CONTENT_ON) return;
    try {
      Object.keys(FIX).forEach(function (i) {
        var c = null; for (var k = 0; k < C.length; k++) if (C[k].i == i) c = C[k];
        if (c && D[SET[i]] && !has(c, D[SET[i]])) FIX[i](c);
      });
    } catch (e) { if (w.console) console.warn('content.js', e); }
  }
  // called by the portal's main script right after its course list (var C) is built
  w.lmsContent = function (C) {
    fix(C);
    // the online copy (course-sync) replaces lessons and then rebuilds the lists: check again just before that
    var rb = w.rebuildD;
    if (typeof rb == 'function' && !rb.__content) {
      var n = function () { if (w.C) fix(w.C); return rb.apply(this, arguments); };
      n.__content = 1; w.rebuildD = n;
    }
  };
})(window);
