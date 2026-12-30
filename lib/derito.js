/* Derítőlámpák: a nap mellett három-öt halvány, árnyék nélküli lámpa világít minden pályán (visszavert fény, peremfény, este a neonok).
   A three.js mindegyikre külön lemásolta a teljes csillogásszámítást, és minden képpontra le is futtatta.
   Most a nap számítása marad a régi, a többi lámpa egyetlen közös ciklusban fut. Matt, nem fémes felületen (út, fű, fal, szikla, lomb)
   a halvány lámpáknak csak a szórt fénye számít: a csillogásuk ott a látható határ alatt van. Autón, üvegen, vízen, fémen minden a régi.
   A takarekos.js után kell betölteni, mert ugyanazt a kódrészt egészíti ki. */
import * as THREE from "three";
import "./takarekos.js";
const C=THREE.ShaderChunk,K="lights_fragment_begin",t=C[K],
 a="for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {",i=t.indexOf(a),v="#pragma unroll_loop_end",j=t.indexOf(v,i);
if(i<0||j<0)throw new Error("A three.js "+K+" kódja megváltozott, a derítőlámpák nem köthetők be");
C[K]=t.slice(0,i)+a.replace("NUM_DIR_LIGHTS","NUM_DIR_LIGHT_SHADOWS")+t.slice(i+a.length,j+v.length)+`
	#if NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS
	#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )
	bool matt = material.roughness > .55 && max( material.specularColor.r, max( material.specularColor.g, material.specularColor.b ) ) < .09;
	#endif
	for ( int k = NUM_DIR_LIGHT_SHADOWS; k < NUM_DIR_LIGHTS; k ++ ) {
		getDirectionalLightInfo( directionalLights[ k ], directLight );
		#if defined( STANDARD ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )
		if ( matt && max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) < .35 ) {
			reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );
			continue;
		}
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#endif`+t.slice(j+v.length);
