// Curated source summaries; these are not personal medical clearance.
const source='https://www.nhs.uk/live-well/exercise/sitting-exercises/';
const moves=[
  {id:'chest',name:'Seated chest stretch',position:'Seated',grip:'No gripping',setup:'Stable chair, feet supported',steps:['Sit tall with shoulders relaxed down and back.','Open your arms to the sides and gently lift your chest.','Hold a comfortable stretch for 5–10 seconds; the NHS suggests up to 5 repetitions.'],source,sourceName:'NHS · Sitting exercises'},
  {id:'neck',name:'Gentle neck rotation',position:'Seated',grip:'No gripping',setup:'Stable chair, feet supported',steps:['Sit upright and look ahead, shoulders relaxed.','Turn toward one shoulder only as far as comfortable.','Hold for 5 seconds, return to center, then change sides; the NHS suggests 3 each side.'],source,sourceName:'NHS · Sitting exercises'},
  {id:'hip',name:'Seated hip marching',position:'Seated',grip:'Gripping needed',setup:'Stable chair with sides you can hold',steps:['Sit upright and hold the chair at your sides.','Lift one bent knee within a comfortable range, then lower with control.','Alternate legs; the NHS suggests 5 lifts per side.'],source,sourceName:'NHS · Sitting exercises'}
];
const safety='These NHS examples need a stable chair without wheels and feet supported on the floor. They may not suit your body or wheelchair setup. Check with your care team if unsure, especially for children. Stop for pain or feeling unwell; resting is always an option.';
const meals=[
 {name:'No-chop yogurt bowl',ingredients:['Plain yogurt or a suitable alternative','Ready-to-eat oats','Prewashed berries'],steps:'Combine in a bowl. Check each package for allergens and nutrition.',allergens:'Dairy in regular yogurt; check oats and alternatives for allergens.'},
 {name:'Easy bean bowl',ingredients:['Ready-to-eat beans','Precut vegetables','Ready-to-eat rice'],steps:'Use easy-open packaging or ask for help opening it. Follow package heating instructions.',allergens:'Check all package labels, especially sauces. This is not a swallowing-safe or medical diet.'}
];
module.exports={moves,meals,safety};
