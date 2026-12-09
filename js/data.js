/**
 * SITE CONTENT
 * ---------------------------------------------------------------------------
 * Every word, link and number on the site lives in this file.
 * Edit the values below and reload; the page rebuilds itself from it.
 *
 * Anything marked PLACEHOLDER is a rough guess: replace it with the real details.
 * The project drawings come from js/figures.js (made by tools/make-figures.py).
 */
window.SITE = {
  /* ---------------------------------------------------------------- person */
  person: {
    firstName: "Mihika",
    fullName: "Mihika Mukherjee",
    school: "Purdue University",
    degree: "B.S. Industrial Engineering",
    minor: "Mathematics",
    classOf: "2028",
    city: "West Lafayette, IN",
    email: "mukher89@purdue.edu",
    linkedin: "https://www.linkedin.com/in/mihika-mukherjee1/",
    github: "https://github.com/mmihikam",
    resume: "",                         // e.g. "assets/Mihika-Mukherjee-Resume.pdf"; links appear once set
    portrait: "",                       // e.g. "assets/portrait.jpg" (shown in the about window)
  },

  /* ------------------------------------------------------------ home window */
  home: {
    sub: "Industrial engineering, minor in mathematics, Purdue University",
  },

  /* --------------------------------------------------------- about window */
  about: {
    title: "Industrial engineering student",
    intro: [
      "I’m Mihika, a third-year industrial engineering student at Purdue University with a minor in mathematics. I enjoy working with hardware and learning how processes work, and I like finding the changes that make them run better.",
    ],
    skills: [
      { group: "Process", items: ["Value stream mapping", "Root cause analysis"] },
      { group: "Design", items: ["Design thinking", "Autodesk CAD", "Prototyping", "User surveys"] },
      { group: "Programming", items: ["Python (Pandas, NumPy)", "C", "SystemVerilog", "MATLAB", "Java", "JavaScript"] },
      { group: "Hardware", items: ["Circuit schematics", "LTspice", "KiCad"] },
      { group: "Tools", items: ["Microsoft Office", "Microsoft Azure Foundry"] },
    ],
    courses: [
      "Electrical Engineering Fundamentals I and II",
      "Electrical Engineering Fundamentals Lab",
      "Digital System Design",
      "Microprocessor Systems and Interfacing",
      "Advanced C Programming",
      "Discrete Math for Computer Engineering",
      "Python for Data Science",
    ],
  },

  /* ------------------------------------------------------------ experience */
  /* Shown as its own section near the top, and in the experience window.
     `points` are short lines about the work; `project` links to a project file. */
  experience: [
    {
      org: "Activera Consulting",
      title: "Summer Intern",
      time: "June to July 2026",
      place: "Houston, TX",
      text: "Worked with energy and business clients on AI adoption and process improvement.",
      points: [
        "Researched and developed a curriculum for an energy client to train its employees on AI",
        "Designed and built a web tool for workflow mapping that turns a list of steps into a value stream map",
        "Built and implemented an AI workforce strategy for a client company",
        "Planned and ran a social media strategy for the business that reached its 2,000-follower target",
      ],
      project: "vsm",
    },
    {
      org: "Jamun Business Solutions",
      title: "Product Design Intern",
      time: "May to August 2025",
      place: "San Diego, CA",
      text: "Designed and tested website layouts and taught workshops on AI tools.",
      points: [
        "Led and moderated more than ten workshops to help participants build technical skills in the latest AI tools",
        "Prototyped and designed more than ten variations of the company’s website layout",
        "Built and published websites for A/B testing to find the higher-performing design",
      ],
      project: "",
    },
  ],

  /* -------------------------------------------------------------- projects */
  /* Order here = order on the page. `figure` names a drawing in js/figures.js.
     `link` + `linkLabel` add a button in the project's window ("" for none).
     `group: true` means a team project ("What we did" instead of "What I did").
     `results`, `reflection`, `parts` and `team` are optional: empty hides them. */
  projects: [
    {
      id: "vsm",
      figure: "vsm",
      title: "AI Value Stream Map Tool",
      tagline: "A web tool that turns a list of workflow steps into a value stream map",
      category: "Process improvement",
      org: "Activera Consulting",
      year: "2026",
      stack: ["JavaScript", "HTML and CSS", "GitHub Pages"],   // PLACEHOLDER: add the AI model or API if there is one
      link: "https://mmihikam.github.io/vsm/",
      linkLabel: "Try the tool",
      overview:
        "Value stream maps show a process from start to finish and make delays easy to spot. They’re usually drawn by hand in a workshop and rarely get updated. During my internship at Activera Consulting I built a tool that makes one from a list of steps.",
      problem:
        "Most people who would use it have never drawn a value stream map, so the tool had to make sense to someone seeing one for the first time and still cover the kinds of steps a real workflow has.",
      // PLACEHOLDER: add a sentence on exactly what the AI does
      approach:
        "You name a workflow and add its steps in order. Each step is one of six types: a task, a wait, a decision, a customer touchpoint, an outside vendor or a handoff between departments. You give each one a time, an owner and a cost level. The tool draws the map, totals the time, points out the longest delays and exports a PDF.",
      results: [],
      parts: [],
      team: [],
    },
    {
      id: "waste-reduction",
      figure: "bottle",
      title: "Reducing Product Waste",
      tagline: "Redesigning a moisturizer bottle so less product gets stuck inside",
      category: "Product design",
      org: "Engineering design course",
      year: "2024",
      stack: ["Autodesk CAD", "Decision matrix", "User survey"],
      link: "https://mihikam.my.canva.site/portfolio",
      linkLabel: "See the full project",
      overview:
        "A skincare company heard from customers that moisturizer kept getting stuck at the bottom of the bottle where the pump couldn’t reach. The brief was to redesign the packaging so more of it comes out.",
      problem:
        "The formula and the 10 oz size had to stay the same, the cost couldn’t go up much, and the bottle still had to be durable and easy to use. The design target was a parent putting lotion on their kids several times a day, who needed something portable and worth the money.",
      approach:
        "I researched what different consumer groups cared about and used the engineering design process to develop three prototypes in Autodesk CAD, scored on durability, ease of use and how much moisturizer you could get out. I ran user testing and used the feedback to refine and validate the designs. The leaf-shaped bottle came out on top.",
      results: [],                        // PLACEHOLDER: e.g. how much product each design leaves behind
      parts: [],
      team: [],
    },
    {
      id: "equalizer",
      figure: "equalizer",
      title: "Audio Equalizer",
      tagline: "A three-band analog equalizer built from op-amp filters",
      category: "Analog circuits",
      org: "Electrical engineering project",
      year: "2025",
      stack: ["LTspice", "LF356 op-amps", "LM386 amplifier", "Breadboard", "Oscilloscope"],
      link: "https://mmihikam.github.io/AEC/",
      linkLabel: "Read the lab write-up",
      overview:
        "An analog circuit that splits an audio signal into bass, mids and treble, lets you set the volume of each band, then mixes them back together and plays the result through a speaker.",
      problem:
        "Each filter had to cut off close to its design frequency, 320 Hz for the bass and 3,200 Hz for the treble, using standard resistor and capacitor values. The three bands then had to recombine into one clean signal.",
      approach:
        "A low-pass, a band-pass and a high-pass filter split the input. Each band goes through an LF356 op-amp stage with a potentiometer that sets its volume. A summing amplifier puts the three bands back together, and an LM386 power amplifier drives the speaker. We applied signal processing principles to choose the cutoffs, designed the schematic in LTspice, then built the circuit and tested it with an oscilloscope and audio files.",
      results: [
        "Low-pass cutoff measured at 316 Hz, designed for 320 Hz",
        "High-pass cutoff measured at 3,020 Hz, designed for 3,200 Hz",
        "Band-pass edges measured at 301.7 Hz and 3,122 Hz",
        "Every cutoff landed within the 10% tolerance, and the audio played clearly through the speaker",
      ],
      reflection:
        "The first 10 kΩ resistors in the volume stages didn’t give the values we expected, so we replaced them. The small gaps between the designed and measured cutoffs most likely came from the probes and resistor tolerance.",
      schematic: "eqSchematic",
      parts: ["5 LF356 op-amps", "LM386 power amplifier", "3 potentiometers", "Film capacitors", "Resistors", "Audio jack", "Speaker"],
      group: true,
      team: [],
    },
    {
      id: "theremin",
      figure: "theremin",
      title: "Digital Theremin",
      tagline: "Making music through motion sensing",
      category: "Embedded systems",
      org: "Circuits lab",
      year: "2025",                       // PLACEHOLDER
      stack: ["Microcontroller", "PIO", "PWM", "SPI", "C"],   // PLACEHOLDER: check the language and board
      link: "",
      overview:
        "Our theremin uses the distance of each hand from an ultrasonic sensor to control the pitch and volume of a single sustained note. Moving both hands closer or farther changes both at the same time. A screen shows the closest note and the volume you’re playing at, and you can record what you play as MIDI to an SD card.",
      // PLACEHOLDER: the poster doesn't say what was hardest; check this
      problem:
        "The microcontroller had to keep measuring both hands while it played the note, updated the screen and saved recordings, without any of it making the sound stutter.",
      approach:
        "The ultrasonic sensors are read with PIO to measure how far away each hand is. The note is played with PWM through an amplifier and a speaker. A TFT LCD on SPI shows the current note and volume, and MIDI data is written to a microSD card, also over SPI.",
      results: [],
      parts: ["Ultrasonic distance sensors", "Speaker", "TFT LCD display", "Amplifier module", "NeoPixel LED strip", "MicroSD card socket", "4×4 keypad"],
      group: true,
      team: [],
    },
  ],
};
