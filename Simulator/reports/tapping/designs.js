// The ways to share it out: [per level, levels that count] for RR Lyrae, Proper Motion, Galactic Coupling, Local Group Coupling
const D={ K:[[.04,10],[.025,20],[.025,20],[.03,9]], H:[[.05,10],[.02,20],[.025,20],[.03,9]], G:[[.06,10],[.025,20],[.02,20],[.03,9]], today:[[0,1],[0,1],[0,1],[.03,9]], A:[[.06,15],[.02,30],[.01,25],[.03,9]], B:[[.12,10],[.02,20],[.01,20],[.03,9]], C:[[.1,12],[.02,20],[.01,20],[.03,9]], E:[[.15,8],[.02,20],[.01,20],[.03,9]], F:[[.15,10],[.01,20],[.005,20],[.03,9]] };
const N=['RR Lyrae','Proper Motion','Galactic Coupling','Local Group Coupling'];
module.exports=k=>Object.fromEntries((D[k]||JSON.parse(k)).map(([handSec,handLevels],i)=>[N[i],{handSec,handLevels}])); module.exports.N=N;
