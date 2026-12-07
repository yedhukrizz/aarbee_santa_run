// Non-Repeating Structural Steel Detailing Question Bank (24+ High-Craft Questions)
(function (global) {
  const STEEL_QUESTIONS = [
    {
      q: 'In structural steel drawings, what does "W14x90" specify?',
      options: [
        'Wide-flange beam, ~14 in. nominal depth, 90 lb/ft',
        'Weld size 14 mm, length 90 mm',
        'Width 14 ft, span 90 ft',
        'Grade 90 steel plate, 14 mm thick'
      ],
      ans: 0
    },
    {
      q: 'Which ASTM specification covers standard high-strength structural bolts (120 ksi)?',
      options: ['ASTM A307', 'ASTM F3125 Gr. A325', 'ASTM A36', 'ASTM A500'],
      ans: 1
    },
    {
      q: 'What is a "gusset plate" primarily used for in steel detailing?',
      options: [
        'Covering roof drainage scuppers',
        'Connecting diagonal bracing members to beams and columns',
        'Anchoring concrete slabs to soil',
        'Supporting architectural ceiling tiles'
      ],
      ans: 1
    },
    {
      q: 'Why is a steel beam "coped" at its end during detailing?',
      options: [
        'To reduce primer paint usage',
        'To clear the flange of a supporting girder for a flush top connection',
        'To increase its bending capacity',
        'To allow electrical conduit through the web'
      ],
      ans: 1
    },
    {
      q: 'In an AWS/AISC welding symbol, what does a circle at the arrow-reference junction mean?',
      options: ['Field weld', 'Weld all around', 'Grind flush', 'Plug weld'],
      ans: 1
    },
    {
      q: 'What does a darkened flag at the junction of a welding symbol indicate?',
      options: ['Shop weld only', 'Field weld (performed on site)', 'Temporary tack weld', 'Back gouge required'],
      ans: 1
    },
    {
      q: 'What is "camber" in a structural steel beam?',
      options: [
        'An intentional upward curve to offset dead-load deflection',
        'A corrosion-resistant zinc primer',
        'A type of headed shear stud',
        'The pitch between anchor rods'
      ],
      ans: 0
    },
    {
      q: 'Which connection type transfers both shear and full bending moment?',
      options: ['Single-plate shear tab', 'Fully Restrained (FR) Moment Connection', 'Double-angle clip', 'Seated beam connection'],
      ans: 1
    },
    {
      q: 'Why does AISC specify minimum edge distance for bolted holes?',
      options: [
        'To prevent bolt tear-out / edge shear failure',
        'To reduce thermal expansion',
        'To prevent galvanic corrosion',
        'To make galvanizing faster'
      ],
      ans: 0
    },
    {
      q: 'What are "anchor rods" (anchor bolts) used for in steel structures?',
      options: [
        'Fastening column base plates to concrete foundations',
        'Hanging HVAC ducts from purlins',
        'Joining roof girts to eave struts',
        'Aligning stair stringers'
      ],
      ans: 0
    },
    {
      q: 'In Tekla / SDS2 BIM steel detailing, what does "LOD 400" represent?',
      options: [
        'Conceptual massing only',
        'Fabrication-level detail (bolts, welds, plates, assemblies)',
        'Facility demolition sequence',
        'Geotechnical soil report'
      ],
      ans: 1
    },
    {
      q: 'What is a "web stiffener" (transverse stiffener) welded between flanges used for?',
      options: [
        'Preventing web crippling/buckling under concentrated loads',
        'Holding fiberglass insulation',
        'Acting as a roof gutter',
        'Reducing anchor rod diameter'
      ],
      ans: 0
    },
    {
      q: 'What does "O.S.L." stand for when detailing unequal-leg angle clips?',
      options: ['Outstanding Leg', 'Outer Steel Line', 'Overall Span Length', 'Offset Shear Load'],
      ans: 0
    },
    {
      q: 'What is a "column splice" used for in multi-story steel buildings?',
      options: [
        'Connecting two vertical column tiers together',
        'Attaching curtain-wall mullions',
        'Supporting elevator guide rails',
        'Ventilating HSS columns'
      ],
      ans: 0
    },
    {
      q: 'What is the standard oversize hole allowance for a 3/4" bolt in a standard (STD) hole?',
      options: ['1/16" larger (13/16" dia)', '1/4" larger (1" dia)', 'Same diameter (3/4" dia)', '1/2" larger (1-1/4" dia)'],
      ans: 0
    },
    {
      q: 'What does "N.T.S." on a structural steel shop drawing mean?',
      options: ['Not To Scale', 'Normal Tensile Strength', 'New Truss System', 'Nominal Thread Size'],
      ans: 0
    },
    {
      q: 'Which weld type is indicated by a triangle on the welding symbol reference line?',
      options: ['Fillet weld', 'Square-groove weld', 'Plug weld', 'Bevel-groove weld'],
      ans: 0
    },
    {
      q: 'What is the purpose of a "washers / DTI" (Direct Tension Indicator) on A325/A490 bolts?',
      options: [
        'To verify proper bolt pretension/clamping force',
        'To seal water out of the hole',
        'To match paint color',
        'To replace the nut'
      ],
      ans: 0
    },
    {
      q: 'In a slip-critical (SC) bolted connection, how is load primarily transferred?',
      options: [
        'By friction between faying surfaces',
        'By bolt shear only',
        'By adhesive epoxy',
        'By concrete bearing'
      ],
      ans: 0
    },
    {
      q: 'What does "HSS 8x8x1/2" describe?',
      options: [
        'Hollow Structural Section, 8"x8" square tube, 1/2" wall thickness',
        'High Strength Steel, 8 ft long',
        'Heavy Shear Stud, 8" tall',
        'Horizontal Steel Strut, 8" wide'
      ],
      ans: 0
    },
    {
      q: 'Why are "leveling nuts" or "shim packs" used under column base plates?',
      options: [
        'To plumb and set the column to exact elevation before grouting',
        'To increase weld thickness',
        'To insulate the steel from rain',
        'To attach drywall studs'
      ],
      ans: 0
    },
    {
      q: 'What is a "doubler plate" in a moment-frame column web?',
      options: [
        'A plate welded to the panel zone to increase shear strength',
        'A decorative cover over bolts',
        'A roof purlin spacer',
        'A temporary erection cleat'
      ],
      ans: 0
    },
    {
      q: 'What does "E.O.S." or "T.O.S." stand for on steel erection plans?',
      options: [
        'Edge of Slab / Top of Steel',
        'End of Span / Type of Shear',
        'Erection Only System / Total Output',
        'External Offset / Tensile Stress'
      ],
      ans: 0
    },
    {
      q: 'What is the typical minimum fillet weld size governed by?',
      options: [
        'The thickness of the thinner/thicker joined part per AISC Table J2.4',
        'The length of the beam',
        'The color of the primer',
        'The crane hook capacity'
      ],
      ans: 0
    }
  ];

  class QuizDeck {
    constructor() {
      this.deck = [];
      this._refill();
    }
    _refill() {
      this.deck = STEEL_QUESTIONS.map((_, i) => i);
      for (let i = this.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
      }
    }
    next() {
      if (this.deck.length === 0) this._refill();
      const idx = this.deck.pop();
      return STEEL_QUESTIONS[idx];
    }
  }

  global.STEEL_QUESTIONS = STEEL_QUESTIONS;
  global.QuizDeck = QuizDeck;
})(window);
