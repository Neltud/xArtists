// Authored material model: metres, not a reconstruction of actual stone blocks.
export const GIZA_MATERIALS=Object.freeze({
 limestone:Object.freeze({repeatMetres:3,roughness:.98,normalStrength:.72,macro:.13,color:0xffffff}),
 casing:Object.freeze({repeatMetres:2.4,roughness:.98,normalStrength:.50,macro:.075,color:0xffffff}),
 granite:Object.freeze({repeatMetres:1.8,roughness:.98,normalStrength:.65,macro:.09,color:0xffffff}),
 desert:Object.freeze({repeatMetres:5,roughness:1,normalStrength:.72,macro:.15,color:0xffffff})
});
export function gizaMaterialBudget(mobile=false){const size=mobile?512:1024,roughnessSize=512;return Object.freeze({size,roughnessSize,shadowSize:mobile?1024:2048,pixelRatio:mobile?1.35:1.7,textureCount:12,rgbaBytes:4*(2*size*size+roughnessSize*roughnessSize)*4,mipRGBABytes:Math.ceil(4*(2*size*size+roughnessSize*roughnessSize)*4*4/3)});}
// U follows the course along a face. Surface V measures the sum of vertical rise
// and horizontal setback, continuous over a riser/ledge seam. No quad-local
// random texture phase, no change to physical coordinates or block dimensions.
export function pyramidSurfaceUV(p,side,point,repeatMetres){const [x,y,z]=point;if(![x,y,z,p.x,p.z,p.width,p.depth,repeatMetres].every(Number.isFinite)||repeatMetres<=0||!Number.isInteger(side)||side<0||side>4)throw Error('Invalid pyramid UV');const phase=(p.x*.37+p.z*.13)/repeatMetres;
 if(side===4)return [(p.x+x)/repeatMetres,(p.z+z)/repeatMetres];
 const across=side===0?x:side===1?z:side===2?-x:-z,inset=side===0||side===2?p.depth/2-Math.abs(z):p.width/2-Math.abs(x);
 return [across/repeatMetres+phase,(y+inset)/repeatMetres];
}
export function terrainUV(x,z){return [x/GIZA_MATERIALS.desert.repeatMetres,z/GIZA_MATERIALS.desert.repeatMetres]}
export function terrainTint(x,z){const n=.025*Math.sin(x*.018+z*.014)+.018*Math.cos(x*.023-z*.016);return [.97+n,.97+n,.97+n*.8]}
export function pyramidTint(side,y,height){const f=Math.max(0,Math.min(1,y/height));const tint=.97+.02*Math.sin(f*5.2+side*.8);return [tint,tint,tint];}
// Macro weathering multiplies *linear albedo* only. No painted shadow or extra
// sampler, no world-space displacement, no artificial building reconstruction.
export function applyGizaMacro(material,strength){material.onBeforeCompile=shader=>{shader.uniforms.gizaMacroStrength={value:strength};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGizaWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGizaWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGizaWorld;\nuniform float gizaMacroStrength;').replace('#include <color_fragment>','#include <color_fragment>\nfloat gizaBroad = sin(vGizaWorld.x*.031 + vGizaWorld.z*.027) * sin(vGizaWorld.z*.019 - vGizaWorld.y*.035);\nfloat gizaMedium = sin(vGizaWorld.x*.119 + vGizaWorld.z*.085 + vGizaWorld.y*.045);\nfloat gizaStrata = sin(vGizaWorld.y*.48 + .7*sin(vGizaWorld.x*.032+vGizaWorld.z*.051));\ndiffuseColor.rgb *= 1.0 + gizaMacroStrength*(.54*gizaBroad+.28*gizaMedium+.18*gizaStrata);');};material.customProgramCacheKey=()=> 'giza-metric-material-v1';return material;}
