/* ingage EduTech – Manufacturing Industry Readiness Program, MIRP (course 27): its lessons, tests and projects.
 * Days 1–7 are modules (Module 1–7) and Days 8–10 practicals (Practical 1–3, on the shop floor), each with reading sessions
 * and a 5-question MCQ test. No capstone projects: the practicals take their place.
 * Day titles, hours, modes and assessment areas are in mirp.js (w.MIRP), which loads first.
 * Everything here can be edited later in Admin → Courses (course 27): the online copy (MongoDB) overrides this file.
 */
(function (w) {
  'use strict';
  var ID = 27;
  // per day, in the order of w.MIRP.days: [[[session title, text], …], [[question, [4 options], answer index], …]]
  var DAYS = [
    [[
      ['Fractions, decimals, percentages and ratios', 'Shop-floor numbers are rarely whole. A drawing may say 12½ mm, a report may ask for a 3.5% scrap rate and a mixing chart may give a 4 : 1 ratio.\n\nPractise converting between fractions, decimals and percentages, and scaling a ratio up or down for a bigger batch.'],
      ['Units, metric measurements and conversions', 'Manufacturing uses SI units: millimetres, metres, kilograms, newtons, litres and seconds. Some customers and older machines use inches (1 inch = 25.4 mm).\n\nAlways write the unit next to the number and convert before you calculate.'],
      ['Tolerances and dimensional calculations', 'A dimension such as 25.00 ± 0.05 mm means any part between 24.95 and 25.05 mm is good. The tolerance band is 0.10 mm.\n\nCheck every measured value against the lower and upper limits, not only against the nominal size.'],
      ['Production-rate calculations', 'Cycle time is the time to make one part. Output per hour = 3600 ÷ cycle time in seconds. Efficiency = actual output ÷ planned output × 100.\n\nThese numbers tell a supervisor whether the shift will meet its target.']], [
      ['A shaft is drawn as 25.00 ± 0.05 mm. Which measured size is acceptable?', ['24.93 mm', '25.04 mm', '25.06 mm', '25.10 mm'], 1],
      ['How many millimetres are there in 2 inches?', ['50.8 mm', '25.4 mm', '20 mm', '54 mm'], 0],
      ['A machine has a cycle time of 30 seconds. How many parts can it make in one hour?', ['60', '100', '120', '300'], 2],
      ['A batch of 400 parts has 10 rejects. What is the rejection rate?', ['0.25%', '4%', '10%', '2.5%'], 3],
      ['A coolant is mixed 1 : 20 with water. How much concentrate is needed for 21 litres of mix?', ['2 litres', '1 litre', '0.5 litre', '20 litres'], 1]]],
    [[
      ['Force, pressure, work, power and energy', 'Force is measured in newtons (N); pressure is force on an area (1 bar ≈ 100 kPa); work = force × distance; power is how fast work is done, in watts.\n\nHydraulic and pneumatic machines use pressure to make large forces.'],
      ['Torque and rotational speed', 'Torque is a turning force: force × the distance from the centre (N·m). Rotational speed is in revolutions per minute (rpm).\n\nTightening a bolt to the right torque keeps a joint safe: too little and it loosens, too much and the thread or part breaks.'],
      ['Friction, heat and temperature', 'Friction resists sliding and turns energy into heat. Lubrication reduces friction and wear; coolant carries heat away from the cutting zone.\n\nHeat makes metal expand, so parts are measured at room temperature.'],
      ['Fluid flow and electrical fundamentals', 'Fluids flow from high to low pressure; a blocked filter cuts flow. Voltage (V) pushes current (A) through a resistance (Ω): V = I × R.\n\nNever work on a live panel: isolate, lock out and test before touching.']], [
      ['Torque is…', ['A turning force: force × distance from the centre', 'The speed of a motor', 'The weight of a part', 'Air pressure in a pipe'], 0],
      ['Which unit is used for pressure?', ['Newton-metre', 'Watt', 'Bar or pascal', 'Ampere'], 2],
      ['Why is coolant used when machining?', ['To paint the part', 'To carry heat away and reduce wear', 'To make the part heavier', 'To increase friction'], 1],
      ['Using V = I × R, what current flows through 10 Ω at 230 V?', ['2.3 A', '230 A', '2300 A', '23 A'], 3],
      ['Parts are measured at room temperature because…', ['Metal expands when hot, so a hot part reads larger', 'Gauges do not work when cold', 'It is a company rule only', 'Hot parts are lighter'], 0]]],
    [[
      ['Metals, alloys and material properties', 'Steel is iron with carbon; stainless steel adds chromium against rust; aluminium is light; brass and bronze are copper alloys.\n\nHardness, strength and ductility decide which material a part is made from and how it is machined.'],
      ['Hardness and corrosion', 'Hardness is resistance to scratching or denting, checked on scales such as Rockwell (HRC). Corrosion is a chemical attack, like rust on steel.\n\nCoatings, oils and dry storage protect parts from corrosion.'],
      ['Lubricants, coolants and cleaning agents', 'Oils and greases lubricate; water-based coolants cool and flush chips; solvents and washers remove oil and dirt before assembly.\n\nRead the safety data sheet (SDS) before using any chemical.'],
      ['Contamination control', 'In precision systems such as fuel injection, a particle smaller than a human hair can block a nozzle. Clean rooms, caps on open ports, gloves and lint-free cloths keep parts clean.']], [
      ['Stainless steel resists rust mainly because it contains…', ['Lead', 'Chromium', 'Sulphur', 'Plastic'], 1],
      ['What does a Rockwell (HRC) test measure?', ['Length', 'Weight', 'Hardness', 'Colour'], 2],
      ['Before using a new chemical you should read…', ['The shift roster', 'The machine manual only', 'The canteen menu', 'Its safety data sheet (SDS)'], 3],
      ['Why are open ports on a fuel component capped?', ['To keep out dirt and particles', 'To make it look finished', 'To add weight', 'To cool it'], 0],
      ['Brass is an alloy of copper and…', ['Iron', 'Zinc', 'Carbon', 'Chromium'], 1]]],
    [[
      ['Numerical reasoning and process flow', 'Read a process flow chart step by step: input, operation, inspection, output. Spot where parts wait, move or get checked.\n\nSimple arithmetic on the flow (parts per hour at each step) shows the bottleneck: the slowest step sets the line speed.'],
      ['Observation and cause-and-effect analysis', 'Good problem-solving starts with facts: what, where, when and how many. A fishbone (Ishikawa) diagram sorts possible causes into Man, Machine, Method, Material, Measurement and Environment.'],
      ['5 Why and basic troubleshooting', 'Ask "why?" until you reach the root cause, then fix that, not only the symptom. Troubleshoot one change at a time and record what you tried.']], [
      ['In a production line, the output is limited by…', ['The fastest step', 'The slowest step (the bottleneck)', 'The first step', 'The packing step only'], 1],
      ['A fishbone diagram is used to…', ['Draw a part', 'Plan the canteen', 'Sort the possible causes of a problem', 'Calculate wages'], 2],
      ['The "5 Why" method helps to find…', ['The root cause', 'A new supplier', 'The shift timing', 'The cheapest tool'], 0],
      ['When troubleshooting a machine you should change…', ['Everything at once', 'Nothing, just wait', 'Only the operator', 'One thing at a time and record it'], 3],
      ['Step A makes 120 parts/hour, step B 90, step C 150. What is the line output per hour?', ['150', '120', '90', '360'], 2]]],
    [[
      ['Technical vocabulary', 'Learn the words used on the shop floor: dimension, tolerance, defect, rework, scrap, fixture, jig, gauge, batch, lot, shift, downtime.'],
      ['Reading SOPs and work instructions', 'A standard operating procedure (SOP) tells you exactly how to do a job, step by step, with the checks and the safety points. Follow it in order and never skip a check.'],
      ['Reporting defects and talking to supervisors', 'Report clearly: what you saw, where, when, how many parts and what you did (for example, "Station 3, 10:15, 4 parts with burrs, parts kept aside, supervisor informed").'],
      ['Shift handover and self-introduction', 'A good handover lists machine status, open problems and pending work. A good self-introduction gives your name, qualification, skills and the role you want, in under a minute.']], [
      ['An SOP is…', ['A standard operating procedure: step-by-step instructions for a job', 'A type of machine', 'A salary slip', 'A safety shoe'], 0],
      ['Which defect report is the clearest?', ['"Something is wrong"', '"Bad parts again"', '"Station 3, 10:15, 4 parts with burrs, kept aside, supervisor informed"', '"Machine not good"'], 2],
      ['"Scrap" means…', ['A part that can be reworked', 'A part that cannot be used and is thrown away', 'A spare part', 'A finished good part'], 1],
      ['A shift handover should include…', ['Only the time you left', 'Your lunch break', 'Nothing, the next shift will find out', 'Machine status, open problems and pending work'], 3],
      ['If an instruction in the SOP is unclear you should…', ['Ask the supervisor before doing the job', 'Guess and continue', 'Skip that step', 'Stop working for the day'], 0]]],
    [[
      ['PPE awareness', 'Personal protective equipment (PPE): safety shoes, safety glasses, ear protection, gloves where allowed, and the right uniform. Never wear loose clothes or gloves near rotating machines unless the SOP says so.'],
      ['5S', 'Sort, Set in order, Shine, Standardise, Sustain: a clean, organised workplace makes problems visible and keeps people safe.'],
      ['Quality fundamentals, inspection and defects', 'Quality means meeting the specification every time. First-piece inspection, in-process checks and final inspection catch defects early. Mark and separate a suspect part; never mix it with good parts.'],
      ['Traceability', 'Traceability links a part to its batch, machine, operator, date and inspection results, so a problem can be traced back and contained quickly.']], [
      ['What does the first S in 5S stand for?', ['Shine', 'Sort', 'Standardise', 'Sustain'], 1],
      ['You find a suspect part. What should you do first?', ['Put it back with the good parts', 'Throw it away quietly', 'Mark it, separate it and inform the supervisor', 'Repair it yourself'], 2],
      ['Traceability means you can find a part\'s…', ['Batch, machine, operator, date and inspection records', 'Price only', 'Colour only', 'Weight only'], 0],
      ['Near a rotating machine you should avoid…', ['Safety glasses', 'Safety shoes', 'Following the SOP', 'Loose clothes and unsafe gloves'], 3],
      ['First-piece inspection is done…', ['At the end of the year', 'On the first part after a setup, before running the batch', 'Only by customers', 'Never'], 1]]],
    [[
      ['Discipline, punctuality and teamwork', 'Plants run on shifts: arriving on time, following rules and supporting the team matter as much as technical skill.'],
      ['Your readiness profile', 'Prepare your eligibility documents, academic details and a one-page resume that lists your MIRP training, skills and practical exposure.'],
      ['Interview practice', 'Practise common questions: tell me about yourself, why manufacturing, how you handle a defect, what 5S means, how you read a drawing. Answer with real examples from the program.']], [
      ['Why is punctuality important in a plant?', ['It is not important', 'Shifts and lines depend on everyone being in place on time', 'Only managers need it', 'To leave early'], 1],
      ['In an interview, "Tell me about yourself" should cover…', ['Your family history', 'Your favourite films', 'Your name, qualification, skills and the role you want', 'Nothing, keep quiet'], 2],
      ['Which document best shows your training to an employer?', ['A one-page resume with your MIRP skills and practical exposure', 'A blank page', 'A bus ticket', 'A photo only'], 0],
      ['Good teamwork on a shift means…', ['Working alone always', 'Hiding problems', 'Leaving work for others', 'Helping colleagues and sharing problems early'], 3],
      ['When answering a technical question you cannot fully answer, you should…', ['Make something up', 'Say what you know honestly and how you would find out the rest', 'Stay silent', 'Change the topic'], 1]]],
    [[
      ['Vernier calipers', 'Read the main scale up to the zero of the vernier, then add the vernier line that matches a main-scale line × the least count (usually 0.02 mm). Check zero before measuring.'],
      ['Micrometers', 'A micrometer measures to 0.01 mm: sleeve reading + thimble reading. Use the ratchet for even pressure and clean the faces first.'],
      ['Engineering drawing interpretation and dimensional tolerances', 'Read the title block, views, dimensions, tolerances and notes. Every critical dimension has a limit; compare your measurement with both limits and record it.']], [
      ['A vernier caliper with a least count of 0.02 mm reads 12 mm on the main scale and the 7th vernier line matches. The reading is…', ['12.7 mm', '12.07 mm', '12.14 mm', '19 mm'], 2],
      ['Before measuring with a micrometer you should…', ['Clean the faces and check zero', 'Heat the part', 'Oil the part heavily', 'Drop it to settle it'], 0],
      ['Why use the ratchet on a micrometer?', ['To go faster', 'To apply the same measuring pressure every time', 'To lock the part', 'To clean it'], 1],
      ['The title block of a drawing shows…', ['The canteen timings', 'Only the colour', 'The operator\'s name', 'The part name, number, material, scale and revision'], 3],
      ['A micrometer usually measures to…', ['1 mm', '0.1 mm', '0.01 mm', '10 mm'], 2]]],
    [[
      ['Manufacturing process awareness', 'Turning, milling, drilling, grinding, heat treatment, washing and assembly: see how raw material becomes a finished part, and where each check happens.'],
      ['Machining demonstrations', 'Watch setups, tool changes and first-off checks. Note the speeds, feeds, coolant and the safety guards.'],
      ['Assembly procedures, tools and fasteners', 'Use the specified tool, fastener grade and sequence. Tighten bolts in the order shown (often a criss-cross pattern) to the specified torque with a calibrated torque wrench, then mark them.']], [
      ['Bolts on a flange are usually tightened…', ['In a circle, fully one by one', 'In a criss-cross sequence, in stages, to the specified torque', 'As tight as possible by hand', 'In any order'], 1],
      ['A torque wrench must be…', ['Calibrated', 'Painted', 'Heavy', 'New every day'], 0],
      ['Which process removes metal with a rotating multi-point cutter?', ['Casting', 'Painting', 'Milling', 'Welding'], 2],
      ['After torquing a critical bolt, many plants ask you to…', ['Loosen it again', 'Hide it', 'Oil the wrench', 'Mark it to show it has been torqued'], 3],
      ['Using the wrong fastener grade can cause…', ['A joint failure', 'A better joint', 'No effect at all', 'A faster line'], 0]]],
    [[
      ['Diesel fuel injection system orientation', 'Follow the fuel from the tank: filter, high-pressure pump, common rail, injectors. Identify each component and why its cleanliness and precision matter.'],
      ['Quality control and defect identification', 'Inspect real components: burrs, scratches, dents, wrong markings, missing parts. Record each defect against the checklist.'],
      ['Shop-floor safety', 'Follow the plant rules: walkways, PPE zones, lock-out/tag-out, high-pressure safety and emergency exits.'],
      ['Competency evaluation and interview preparation', 'The final evaluation covers all eight assessment areas. Your readiness record (scorecard) is shared with the hiring partners, followed by mock and partner interviews.']], [
      ['In a common-rail diesel system, the high-pressure pump sends fuel to…', ['The exhaust', 'The common rail and then the injectors', 'The radiator', 'The gearbox'], 1],
      ['Why is cleanliness critical in fuel injection parts?', ['Tiny particles can block or damage precise nozzles', 'It is not important', 'Dirt improves flow', 'For appearance only'], 0],
      ['Lock-out/tag-out (LOTO) is used to…', ['Speed up a machine', 'Lock the canteen', 'Make sure a machine cannot be started during maintenance', 'Record attendance'], 2],
      ['You find a burr on a component during inspection. It is…', ['A good part', 'A tool', 'A safety rule', 'A defect to record and separate'], 3],
      ['Your MIRP readiness record is used to…', ['Show your readiness to hiring partners', 'Book a holiday', 'Order tools', 'Nothing'], 0]]],
  ];
  w.MIRP_CUR = DAYS.map(function (d, i) {
    var k = i + 1;
    return { u: 'm' + k, t: w.MIRP.days[i].title, pr: w.MIRP.days[i].practical ? 1 : 0, ls: d[0].map(function (s, j) { return { u: 'm' + k + 'r' + (j + 1), ty: 'read', t: s[0], du: '', url: '', tx: s[1] }; }),
      qs: d[1].map(function (q) { return { q: q[0], o: q[1], a: q[2] }; }) };
  });
})(window);
