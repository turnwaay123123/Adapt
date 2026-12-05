// Curated source summaries; these are not personal medical clearance.
const source='https://www.nhs.uk/live-well/exercise/sitting-exercises/';
const moves=[
  {id:'chest',name:'Seated chest stretch',position:'Seated',grip:'No gripping',setup:'Stable chair, feet supported',steps:['Sit tall with shoulders relaxed down and back.','Open your arms to the sides and gently lift your chest.','Hold a comfortable stretch for 5–10 seconds; the NHS suggests up to 5 repetitions.'],source,sourceName:'NHS · Sitting exercises'},
  {id:'neck',name:'Gentle neck rotation',position:'Seated',grip:'No gripping',setup:'Stable chair, feet supported',steps:['Sit upright and look ahead, shoulders relaxed.','Turn toward one shoulder only as far as comfortable.','Hold for 5 seconds, return to center, then change sides; the NHS suggests 3 each side.'],source,sourceName:'NHS · Sitting exercises'},
  {id:'hip',name:'Seated hip marching',position:'Seated',grip:'Gripping needed',setup:'Stable chair with sides you can hold',steps:['Sit upright and hold the chair at your sides.','Lift one bent knee within a comfortable range, then lower with control.','Alternate legs; the NHS suggests 5 lifts per side.'],source,sourceName:'NHS · Sitting exercises'}
];
const safety='Check each exercise’s setup. Use stable support and a chair without wheels for seated exercises. They may not suit your body or wheelchair setup. Check with your care team if unsure, especially for children. Stop for pain or feeling unwell; resting is always an option.';
const meals=[
 {name:'No-chop yogurt bowl',ingredients:['Plain yogurt or a suitable alternative','Ready-to-eat oats','Prewashed berries'],steps:'Combine in a bowl. Check each package for allergens and nutrition.',allergens:'Dairy in regular yogurt; check oats and alternatives for allergens.'},
 {name:'Easy bean bowl',ingredients:['Ready-to-eat beans','Precut vegetables','Ready-to-eat rice'],steps:'Use easy-open packaging or ask for help opening it. Follow package heating instructions.',allergens:'Check all package labels, especially sauces. This is not a swallowing-safe or medical diet.'}
];

const sources={
  sitting:[source,'NHS · Sitting exercises'],
  strength:['https://www.nhs.uk/live-well/exercise/strength-exercises/','NHS · Strength exercises'],
  balance:['https://www.nhs.uk/live-well/exercise/balance-exercises/','NHS · Balance exercises'],
  flexibility:['https://www.nhs.uk/live-well/exercise/flexibility-exercises/','NHS · Flexibility exercises'],
  chair:['https://www.uclh.nhs.uk/patients-and-visitors/patient-information-pages/home-exercises-improve-strength-and-balance-following-hospital-admission','UCLH · Chair exercises'],
  shoulders:['https://www.ouh.nhs.uk/patient-guide/leaflets/files/106308exercise.pdf#page=10','Oxford University Hospitals · Seated exercise programme']
};
function addMove(id,name,position,grip,guide,setup,steps){
  const [source,sourceName]=sources[guide];
  moves.push({id,name,position,grip,setup,steps,source,sourceName});
}
const seated='Seated',standing='Standing',free='No gripping',supported='Gripping needed';
const chair='Use a stable chair without wheels.',support='Stand behind a stable chair with your hands on its back.';
addMove('twist','Seated upper-body turn',seated,free,'sitting',chair,['Sit upright with feet planted and arms crossed over your chest.','Keep your hips still as you turn gently to one side. Return to centre and switch sides.']);
addMove('ankle','Seated ankle stretch',seated,supported,'sitting',chair,['Hold the side of your chair and straighten one leg.','Point your toes away and then toward you. Lower the foot and change legs.']);
addMove('knees','Seated knee extension',seated,free,'chair',chair,['Straighten one knee in front of you.','Pause comfortably, lower the foot and switch legs.']);
addMove('foot','Seated foot taps',seated,free,'chair',chair,['Rest one heel on the floor.','Draw the toes toward you, then point them away. Change feet.']);
addMove('roll','Seated shoulder rolls',seated,free,'shoulders',chair,['Sit upright with relaxed arms.','Lift your shoulders, circle them back, then let them settle.']);
addMove('side-bend','Standing side bend',standing,free,'flexibility','Stand with feet about hip-width apart.',['Let one hand slide down the outside of your leg within a comfortable range.','Come upright and change sides.']);
addMove('wall-calf','Wall calf stretch',standing,free,'flexibility','Place both palms against a stable wall.',['Step one foot back with its heel down and knee straight.','Bend the front knee gently, then return and switch sides.']);
addMove('squat','Supported mini-squat',standing,supported,'strength',support,['With feet hip-width apart, bend both knees a little, keeping your back straight.','Keep knees pointing forward as you rise slowly.']);
addMove('calves','Supported calf raises',standing,supported,'strength',support,['Slowly rise onto the balls of both feet.','Lower both heels with control.']);
addMove('leg-side','Supported sideways leg lift',standing,supported,'strength',support,['Keep your hips level as you lift one leg out to the side.','Lower the leg, then try the other side.']);
addMove('leg-back','Supported backward leg lift',standing,supported,'strength',support,['Keep your torso upright as one straight leg moves behind you.','Bring the foot back under you and switch legs.']);
addMove('side-step','Sideways walking',standing,free,'balance','Stand near a wall with clear space beside you.',['Soften your knees and step sideways.','Bring the trailing foot alongside the first. Reverse direction when comfortable.']);
addMove('heel-toe','Heel-to-toe walk',standing,free,'balance','Use a clear path alongside a wall for fingertip support.',['Set one heel just ahead of the toes of your other foot.','Look ahead and alternate feet, pausing if you feel unsteady.']);
addMove('stand','Sit to stand','Mixed',free,'strength',chair,['Sit near the front with feet hip-width apart and lean forward slightly.','Rise slowly using your legs. Look ahead and lower yourself back onto the chair.']);

const upperBody=new Set(['neck','chest','roll','twist']);
for(const move of moves)move.focus=upperBody.has(move.id)?'Upper body':move.id==='side-bend'?'Trunk':'Lower body';
module.exports={moves,meals,safety};
