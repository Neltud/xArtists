import {compactCityGuidance,quickGuideLabels} from './city-quick-guide.mjs';
import {interiorContactEligible,packInteriorContacts} from './city-interior-contact.mjs';
import {conversationShot,createLocalDialogueVoice,dialogueRouteChoice} from './city-npc-conversation.mjs';
import {dialogueText,dialogueTemplate,dialogueFallbackNotice,localizedResidentStory,localizedScriptedDialogue} from './city-dialogue-locale.mjs';
import {exteriorShadowCasters} from './city-ground-shadow.mjs';
import {NARRATIVE_ID,narrativeRoute,narrativeStatus,narrativeInitialChoice} from './city-narrative.mjs';
import {addWallTerminal,terminalCameraPose} from './city-wall-terminal.mjs';
import {roomExitGuide,connectorExitGuide,indoorExitCue,roomTerminalGuide,indoorTerminalCue} from './city-exit-guidance.mjs';
import {normalizeSkyMode,skyWeather} from './city-sky-weather.mjs';
import {flightTrialIdle,flightTrialActive,flightTrialCanStart,flightTrialCanRemainReady,startFlightTrial,advanceFlightTrial,flightTrialHint,appendFlightTrialMarker} from './city-flight-trial.mjs';
import {openHdrEnvironment} from './city-hdr-environment.mjs';
import {openSurfacePack} from './city-surface-pack.mjs';
import {openStarSkyTexture,STAR_SKY} from './city-star-sky.mjs';
import {createCanalReflection,canalReflectionEligible} from './city-canal-reflection.mjs';
import {createSolarShadow,solarShadowEligible,solarShadowFrame} from './city-solar-shadow.mjs';
import {createWheelSurfaceFX} from './city-wheel-surface-fx.mjs';
import {mallStop,mallPath,mallDossier,mallVisitMemory} from './city-mall-wayfinding.mjs';
import {mallUnits,MALL_STATUS,mallNearUnit,mallUnitAt,mallInForum,mallResidents,addMallArchitecture,addMallVault} from './city-mall.mjs';
import {addLibraryArchitecture,addLibraryVault,addLibraryObject,addLibraryExterior} from './city-library.mjs';
import {antibesSite,antibesDateReady,antibesLoadEligible,validateAntibesRuntime,readyAntibesRuntime,antibesRegion,routeAntibes,promenadeTarget,isAntibesTarget,onPromenade,antibesMapAreas,promenadeMapPath,saveAntibesPosition,recoverAntibesPosition,ANTIBES_CHECKPOINT_KEY,antibesCollisionOverride,antibesWorldGround} from './city-antibes-runtime.mjs';
import {ANTIBES_WORLD_PLACEMENT,ANTIBES_WORLD_RECT,ANTIBES_RETURN} from './city-antibes-placement.mjs';
import {ANTIBES_TRANSITION,appendAntibesTransition} from './city-antibes-transition.mjs';
import {addAntibes} from './city-antibes-geometry.mjs';
import {PROMENADE_ID,PROMENADE_SEGMENTS,promenadeDay,promenadeGeometryTriangles} from './city-antibes-promenade.mjs';
import {buildStaticCullRanges,staticVisibleRanges} from './city-static-culling.mjs';
import {openHeistScore} from './city-heist-score.mjs';
import {HEIST_CINEMATIC_DURATION,heistCinematicPose,heistFilmClock,addHeistSetProp} from './city-heist-cinematic.mjs';
import {createCinematicOrbRenderer,cinematicCodeEdges} from './city-cinematic-orb.mjs';
import {introScenes,INTRO_SECONDS,introIndex,introPose} from './city-intro.mjs';
import {createOriginalMusic,originalMusicVenue} from './city-original-music.mjs';
import {secretPathSite,secretPathSession,secretPathCenter,secretPathNear,secretPathCartelNear,secretPathFrontierNear,secretPathFraming,SECRET_PATH_SEGMENTS,SECRET_PATH_STEP} from './city-secret-path.mjs';
import {addSecretPath} from './city-secret-path-geometry.mjs';
import {outdoorArtWorks,outdoorArtNear} from './city-outdoor-art.mjs';
import {physicsPractice,resetPracticeBall,practiceNear,stepPracticeBall,pushPracticeBall,practiceHint,appendPracticePhysics,newPracticeChallenge,advancePracticeChallenge,practiceChallengeHint} from './city-practice-physics.mjs';
import {addOutdoorArtWalk} from './city-outdoor-art-geometry.mjs';
import {civicLandmarks,civicLandmarkNear} from './city-civic-landmarks.mjs';
import {addCivicLandmarks,addParliamentExterior} from './city-civic-landmark-geometry.mjs';
import {stadiumGates,gateDirection,gateLabel,stadiumExitLabel,gateKey,gateYaw,gateVector,gateVectorLocal} from './city-stadium-gates.mjs';
import {addInteriorFloorFinish,usesNewFloorFinish,addInteriorCeiling,ceilingVisible} from './city-interior-finishes.mjs';
import {retailInterior} from './city-retail-interiors.mjs';
import {createPremiumVisit,premiumRoomValid,focusAction,performEditorial,PREMIUM_ENTRY_VIEW} from './premium-bookshop/visit-contract.mjs';
import {mountPremiumHud,premiumCopy} from './premium-bookshop/hud.mjs';
import {BOOKSHOP_ID,bookshopRole,newBookshopState,bookshopSelection,bookshopFeedback,appendBookshopObject,addBookshopClue} from './city-bookshop-pilot.mjs';
import {addStreetGatherings,gatheringResidents,streetGatheringDialogue} from './city-street-gatherings.mjs';
import {addStadiumPlace,addStadiumGatePlaces,stadiumFraming,stadiumFans,stadiumFanDialogue} from './city-stadium-place.mjs';
import {addRealRoads,addUrbanDistrictGround} from './city-road-detail.mjs';
import {protectedRoadPaths} from './city-road-access.mjs';
import {canalStops,canalRouteTarget} from './city-canal-navigation.mjs';
import {streetWind,createStreetRouteGuide} from './city-street-polish.mjs';
import {DRAFT_KEY,decodeLocalDraft,draftBuilding,draftFootprintBlocked,nearDraft,addDraftBuilding} from './city-local-draft.mjs';
import {mountShopRoutes,atShop,shopRouteTarget} from './city-shop-routes.mjs';
import {shopName} from './city-shop-copy.mjs';
import {groundJump,pressControlledJump,stepControlledJump,isAirborne,JUMP_MAX,directionArrow,drawStreetMiniMap} from './city-exploration.mjs';
import {mountCityGps,releaseManualWaypoint} from './city-gps.mjs';
import {shoppingSites,nearbyShopping,shoppingEntry,shoppingRoom,addShoppingBuilding} from './city-shopping.mjs';
import {signPixels,monumentSignPixels} from './city-retail.mjs';
import {plotCatalogue,plotById,parcelSaleInfo} from './city-parcels.mjs';
import {exteriorSignagePanels} from './city-exterior-signage.mjs';
import {loadPlaceCatalog,placeInformation,setPlaceInfoCard,addPlacePlaque} from './city-place-info.mjs';
import {localizedPurpose,localizedHallTitle,localizedPlaceInfo,moduleLocaleLabels} from './city-module-locales.mjs';
import {mountRelics} from './city-relics.mjs';
import {archivistMuseumResponse,archivistName,museumArchivist} from './city-archivist.mjs';
import {appendIntelligenceAvatar,intelligenceResident,intelligenceDialogue} from './city-intelligence-avatars.mjs';
import {emptyArchitecturalLights,packArchitecturalLights} from './city-architectural-light.mjs';
import {anticipateCrossingBrake} from './city-crossing.mjs';
import {addRecoveryRoom,clinicBuilding,clinicExit,clinicRoom,hospitalDue,impactRecovery} from './city-recovery.mjs';
import {localCommunity} from './city-community.mjs';
import {attachDistrict} from './city-district-panel.mjs';
import {landing,hubs} from './city-households.mjs';
import {residentPanel} from './city-community-panel.mjs';
import {createStreetCrowd,museumAudience,nearestCrowdCitizen} from './city-crowd.mjs';
import {avoidCitizenBodies} from './city-pedestrian-contact.mjs';
import {residentForm} from './city-resident-form.mjs';
import {appendXA0267,isXA0267,XA0267_BOUNDS} from './city-genesis-fish.mjs';
import {appendXA0264,isXA0264,XA0264_BOUNDS,XA0264_FOCUS_HEIGHT} from './city-genesis-bird-0264.mjs';
import {appendXA0268,isXA0268,XA0268_BOUNDS,XA0268_FOCUS_HEIGHT} from './city-genesis-eye-cube-0268.mjs';
import {portraitPalettes} from './city-genesis-palettes.mjs';
import {createGenesisRenderer,genesisCharacter,genesisLod,genesisNearSet,genesisActiveSet,genesisRoster,genesisArtwork,genesisOriginal} from './city-genesis-npc.mjs';
import {neighborhoodResidents,neighborhoodDialogue,neighborhoodDetailSet,neighborhoodRenderBudget,appendNeighborhoodSilhouette,PERMANENT_RESIDENTS} from './city-neighborhood-population.mjs';
import {readNeighborhoodMemory,neighborhoodMemoryKey} from './city-resident-lore.mjs';
import {readAcademyMemory,academyMemoryKey,academyResident} from './city-academy-npcs.mjs';
import {createAcademyNpcDialogue} from './city-academy-npc-ui.mjs';
import {openLimestoneTexture,openStreetAshlarTexture} from './city-material-texture.mjs';
import {vehicleMesh} from './city-vehicles.mjs';
import {heroVehicleTargets,vehicleHeroMesh} from './city-vehicle-hero.mjs';
import {createFilmTraffic} from './city-film-traffic.mjs';
import {packVehicleLighting} from './city-vehicle-lighting.mjs';
import {addLocalActivityBlock,culturalActivityLedger} from './city-ledger.mjs';
import {readMysteryMemory,residentResponse} from './city-ambient-life.mjs';
import {addBotanicalCanopies,addEcoSkyline,addBirdFlock} from './city-biosphere.mjs';
import {answerWave,isWaveStation,waveMission} from './city-observation.mjs';
import {entrySign} from './city-entry.mjs';
import {approachEntrance,nearEntrance,entranceAligned,entranceAssistPoint,entranceOpening,entranceStep,entranceReturn,hallExitStep,addEntranceFrame,addEntranceLeaves} from './city-entrances.mjs';
import {marketEntryAligned,marketEntryOpening,marketEntryReturn,marketEntryStep,addMarketEntry} from './city-market-entry.mjs';
import {learningRoutes,completeLearningRoutes,allLearningRoutes,routeFromPage,journeyStepState,initialJourneyStop,guidanceText,districtDisplay,mapPresentation} from './city-orientation.mjs';
import {readFavorites,toggleFavorite,graphicsPreference,destinationBeacon} from './city-wayfinding.mjs';
import {navigationViews,navigationThemes,navigationRows,navigationDistanceLabel,notebookControlScroll} from './city-navigation-menu.mjs';
import {mountActiveJournal} from './city-active-journal.mjs';
import {silverMoon,addSilverMoon} from './city-silver-moon.mjs';
import {lunarTowers,LUNAR_EXTENT,LUNAR_SEAM,lunarRegion,lunarGround,lunarTowerNear,lunarEntryStep,lunarReturn,isLunarTower,lunarRoute} from './city-lunar-access.mjs';
import {addLunarCauseway} from './city-lunar-geometry.mjs';
import {lunarRoom,lunarFloorAction,lunarObject,addLunarInterior,addLunarVault} from './city-lunar-room.mjs';
import {waterMemorySite,waterMemoryLocal,waterMemoryNear,waterMemoryInView,waterMemoryGround,waterMemoryHorizon,waterMemoryFraming,waterMemoryBridgeFraming,waterMemoryMapAreas,waterMemoryBookNear,appendWaterMemoryModel,appendWaterMemoryFallback,appendWaterMemoryAccess} from './city-water-memory.mjs';
import {museumPortalForStep} from './city-museum-doors.mjs';
import {innerDoorKey,innerDoorNear,innerDoorFrame,innerDoorOpening,innerDoorStep,innerDoorArrival,addInnerDoorFrame,addInnerDoorLeaves} from './city-inner-doors.mjs';
import {museumWorld,toMuseum,fromMuseum,connectorHeight,connectorWalkable,connectorMove,connectorLanding,appendMuseumMesh,addMuseumConnectors} from './city-museum-world.mjs';
import {artWallFrames,activeArtRow,selectArtRows,artWallPage,ART_AGE_MS,createArtRailTransition,advanceArtRail,artRailFrames} from './city-art-wall.mjs';
import {createNeltudExhibition} from './city-neltud-exhibits.mjs';
import {selectRenderedArtFrame,readableFrame,frameText,artRefreshAvailability} from './city-art-frame.mjs';
import {vendingCopy} from './city-vending-paper.mjs';
import {appendSignatureAvatar} from './city-signature-rig.mjs';
import {HUMAN_WALK_SPEED,HUMAN_INDOOR_SPEED,HUMAN_RUN_SPEED,HUMAN_STAIR_SPEED,HUMAN_ASSIST_SPEED,HUMAN_MOTION_EPS,pedestrianVelocity,acceptedPedestrianVelocity,pedestrianTurn,createHumanLocomotion,stepHumanLocomotion,humanLocomotionPose} from './city-human-locomotion.mjs';
import {acceptedFootfall} from './city-footfall.mjs';
import {createAmbientPreference} from './city-ambient-preference.mjs';
import {materialColor,scaleMaterial,luxuryProfile,luxuryFinish,addLuxuryFacade,addLuxuryInterior,shadowCasters,urbanLandmarks,addLuxuryLandscape,addFountainEffects,createLuxuryAmbience} from './city-luxury.mjs';
import {appendSignatureBuilding} from './city-signature.mjs';
import {createMuseumSession} from './city-museum-session.mjs';
import {addHatomArchitecture} from './city-hatom-architecture.mjs';
import {buildings,cityEntrances,districts,bounds,roads,exhibitionSites,freeParcels,parcelAt,setLocalDraftObstacle,setTerrainOverride,blocked,blockedVehicle,move,moveVehicle,nearest,districtAt,nearbyGardenKiosk,gardenShops} from './city-map.mjs';
import {interiorFor,insideMove,insideBlocked,nearTerminal,readProgress,visit,answer,xp,cityLight,streetPopulation,quests,stationPoints,nearbyStation,inspectStation,journeyStatus,citizenDialogue} from './city-life.mjs';
import {CAR_RADIUS,drive,readCheckpoint,findRoute,routeLength,navigationCue} from './city-motion.mjs';
import {ELECTRIC_CROSSING_HEIGHT,electricGround,electricInFlight,electricFlightCorridor,electricFlightLandingClear,electricFlightToggle,stepElectricFlight,elevateElectricMesh} from './city-electric-flight.mjs';
import {NPC_RADIUS,walkAroundParkedCar,parkedCarBlocked,carPersonContact,firstTrafficContact,trafficFeedbackReady,stopAt,impactLoss,damageCondition,impactSpeedFactor,impactParticles} from './city-impacts.mjs';
import {roomFor,nearbyRoomPortal,roomTransition,roomZonesFor,museumLocation,museumDoors,nearMuseumExit} from './city-rooms.mjs';
import {readTreasure,treasureSpot,nearbyTreasure,earnKey,claimChest} from './city-treasure.mjs';
import {cityCommerceTarget,moduleTarget,galleryWorkshopTarget,hasGalleryWorkshop,localActivityTarget,createModuleHost} from './module-host.mjs';
import {mountGameLocale} from './city-locale.mjs';
import {hudText,localizedGuidance,localizedDistance,localizedStudioStation} from './city-hud-locale.mjs';
import {surfaceLabel,setSurface,originalSurface,electricNoticeSurface,applySurfaceLocale} from './city-hud-surface-locale.mjs';
import{applyCityChrome,chromeText,setChromeText,chromeDirection,localizedIndoorCue}from'./city-chrome-locale.mjs';
import {localizedBuildingName,localizedResidentRole,localizedDistrictName,localizedActivityLabel} from './city-place-names-locale.mjs';
import {localizedNarrativeStatus,localizeNarrativeMission,narrativeJourneyPresentation,localizedNarrativeRoute,narrativeMissionLabel,narrativeText} from './city-narrative-locale.mjs';
import {localizeQuizFromSource,quizSpeechLocale} from './city-quiz-locale.mjs';
import {createArchivesPbrBridge,archivePbrEligible,archiveMeshFrame} from './city-archives-pbr-bridge.mjs';
import {faceNormals,districtLight,vertexSource,fragmentSource,roomFinish,createStreetTraffic,normalizeTrafficMode,resolveTrafficMode,solarLighting} from './city-visuals.mjs';
import {screenCorners,projectScreen,screenTransform,canUseScreen,canProjectTerminal} from './spatial-screen.mjs';
import {readWallArt,wallPanel,canPaint,setWallArt,eraseWallArt,paintMesh} from './city-art.mjs';
import {STEP,advanceClock,approachVelocity,approachAngle,nextScale,emergencyAutoScale} from './city-performance.mjs';
import {resizeSceneLayers,resolutionStatus} from './city-overlay-resolution.mjs';
import {immersiveRoomCamera,enclosedRoomCamera,enclosedConnectorCamera,zoomDistance,roomCameraBlocked,followCamera,streetWalkCamera,streetWalkCameraEligible,roomDoorCameraClearance,streetBehindLabels,avatarFacing,aimElevation,cameraElevation,dragElevation} from './city-camera.mjs';
import {restingFlight,flying,toggleFlight,boostFlight,stepControlledFlight,eagleHorizontalVelocity,acceptedEagleVelocity,eagleCameraFrame,moveFlight,flightBodyOverlaps,flightContactCitizens,residentLandingFloor,eagleFlightPose,eagleWingMesh,controlledEagleReserve,forceRestFlight,FLIGHT_CLEARANCE} from './city-eagle-flight.mjs';
import {characterMesh,contactShadow,normalizeAvatarOutfit,avatarOutfitKey} from './city-character.mjs';
import {equipmentKey,readLocalEquipment,saveLocalEquipment,compassDestination,equipmentCatalogue} from './city-game-equipment.mjs';
import {inventoryCopy,inventoryLanguage,mountVisualInventory} from './city-visual-inventory.mjs';
import {inspectionSubject,inspectionDescription,inspectionPose,isolatedInspectionPose,projectMarker,layoutMarkers,immersiveRoomMarkers} from './city-inspection.mjs';
import {addRoomForm,addRoomEnclosure,formActive} from './city-room-forms.mjs';
import {addRoomWallDesign} from './city-interior-design.mjs';
import {addActivityFurniture,activityFurnitureControl,activityFurnitureMotion} from './city-activity-furniture.mjs';
import {indoorServiceResident} from './city-indoor-resident.mjs';
import {addMuseumArchitecture} from './city-museum-architecture.mjs';
import {museumPremiumHall,addMuseumPremiumObject,addMuseumPremiumTerminal,addMuseumPremiumFloorMarkers} from './city-museum-premium.mjs';
import {addMarketplaceHallObject,addMarketplaceHallTerminal,addMarketplaceHallFloorMarkers} from './city-marketplace-hall.mjs';
import {archiveArchitecture,archiveFloor,archiveWalls,archiveFrontClosure,archiveFrontVisible,archiveObject} from './city-archives.mjs';
import {addMaterialGalleryArchitecture,addMaterialGalleryObject} from './city-material-gallery.mjs';
import {LAB_RELIEFOSCOPE,LAB_RELIEFOSCOPE_STATION,appendLabReliefoscope,labObjectState,moveLabObject,labObjectReading} from './city-lab-reliefoscope.mjs';
import {EAGLE_MAQUETTE,EAGLE_MAQUETTE_STATION,appendEagleMaquette,eagleMaquetteState,moveEagleMaquette,eagleMaquetteReading} from './city-lab-eagle-maquette.mjs';
import {appendCityAsset,cityAssetForKind,cityAssetScale} from './city-assets.mjs';
import {attachJoystick} from './city-joystick.mjs';
import {mountMobileControls,releaseCaptures,toolsOpen,syncTravelButtons} from './city-mobile-controls.mjs';
import {marketSymbol} from './city-market.mjs';
import {createMarketScreens,facadeScreen,interiorScreen} from './city-market-screen.mjs';
import {streetInformationKind,streetInformationPanels,streetInformationContent,streetInformationText,createStreetInformation,addStreetInformationMounts} from './city-street-information.mjs';
import {interiorInformationPanel,interiorInformationContent,addInteriorInformationMount} from './city-interior-information.mjs';
import {moduleGuidance} from './city-module-guidance.mjs';
let museumStone=null,streetAshlar=null,hdrEnvironment=null,surfacePack=null,starSky=null;
let antibesState=null,antibesNearBuffer=null,antibesFarBuffer=null,antibesConnectorBuffer=null,antibesLoading=false,antibesFailed=false,antibesSaved=null;
try{antibesSaved=JSON.parse(localStorage.getItem(ANTIBES_CHECKPOINT_KEY)||'null')}catch{}
function worldGround(p){return lunarGround(p)??antibesWorldGround(p,antibesState)?.cameraOffset??waterMemoryGround(p);}
function onAntibes(p=player){return antibesRegion(p,antibesState);}
function initAntibes(){
 if(!antibesDateReady()){if(canvas.dataset.antibesState!=='locked')canvas.dataset.antibesState='locked';return;}if(antibesLoading||antibesState||antibesFailed||!gl||!program)return;
 if(!antibesLoadEligible(player,{inside:!!inside})){if(canvas.dataset.antibesState!=='deferred')canvas.dataset.antibesState='deferred';return;}
 canvas.dataset.antibesState='loading';
 antibesLoading=true;
 import('./city-water-memory-pack.mjs').then(pack=>{
  const validation=validateAntibesRuntime(pack.waterMeshGroups);
  if(!gl||gl.isContextLost())throw Error('WebGL unavailable');
  const near=mesh(),far=mesh(),connector=mesh();
  const promenade=promenadeDay(secretPathSession.date,validation.promenadeAudit.ok);
  addAntibes(near,ANTIBES_WORLD_PLACEMENT,{detail:true,promenade});addAntibes(far,ANTIBES_WORLD_PLACEMENT,{detail:false,promenade});appendAntibesTransition(connector);
  if(near.p.length/9!==14590+promenadeGeometryTriangles(promenade,true)||far.p.length/9!==1734+promenadeGeometryTriangles(promenade,false)||connector.p.length/9!==660)throw Error('Terrain geometry mismatch');
  antibesNearBuffer=upload(near,gl.STATIC_DRAW);antibesFarBuffer=upload(far,gl.STATIC_DRAW);antibesConnectorBuffer=upload(connector,gl.STATIC_DRAW);
  if(gl.getError()!==gl.NO_ERROR)throw Error('Terrain upload failed');
  const state=readyAntibesRuntime(validation,true);if(!state.active)throw Error('UTC gate closed');
  antibesState=state;setTerrainOverride((p,r,mode)=>antibesCollisionOverride(p,r,state,mode));
  // Restore only from the canonical return anchor and before moving. No
  // query parameter teleports to the territory.
  if(antibesSaved&&!inside&&!driving&&Math.hypot(player.x-ANTIBES_RETURN.x,player.z-ANTIBES_RETURN.z)<.01){
   const recovered=recoverAntibesPosition(antibesSaved,state);if(recovered?.territory)Object.assign(player,recovered.player);
  }
  antibesSaved=null;const routeButton=$('antibesRoute');routeButton.disabled=false;routeButton.textContent='Itinéraire · Antibes';canvas.dataset.antibesState='active';
  const branch=promenadeTarget(state),button=$('antibesPromenadeRoute');button.disabled=!branch;button.textContent=branch?'Itinéraire · '+branch.name:validation.promenadeAudit.ok?'Terrasses des horizons · ouverture dès le 3 janvier UTC':'Terrasses · dégagement indisponible';canvas.dataset.promenadeOpen=String(state.promenade.open);
 }).catch(error=>{antibesFailed=true;antibesState=null;setTerrainOverride(null);for(const buffer of [antibesNearBuffer,antibesFarBuffer,antibesConnectorBuffer])if(buffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(buffer[k]);antibesNearBuffer=antibesFarBuffer=antibesConnectorBuffer=null;canvas.dataset.antibesState='unavailable';console.warn('Antibes unavailable:',error?.message);}).finally(()=>{antibesLoading=false;});
}
function drawAntibes(){
 if(!antibesState?.active)return;
 const d=Math.hypot(player.x+443,player.z+139),c=ANTIBES_TRANSITION.points.some(q=>Math.hypot(q.x-player.x,q.z-player.z)<130);
 if(c||overview)drawMesh(antibesConnectorBuffer);
 if(d<155||overview){const b=d<65&&!overview&&qualityMode!=='performance'?antibesNearBuffer:antibesFarBuffer;drawMesh(b);}
}

let waterMemoryBuffer=null,waterMemoryFallbackBuffer=null,waterMemoryPack=null,waterMemoryLoading=false,waterMemoryFailed=false,canalReflection=null,solarShadow=null,solarShadowAttempted=false;
let selectedOutfit='future';
const $=id=>document.getElementById(id);
const gameLocale=mountGameLocale({document,location:window.location,storage:()=>localStorage,history:window.history,onChange:()=>{applyCityChrome(document,gameLocale.lang);applySurfaceLocale(document,gameLocale.lang);refreshLocaleRoutes();updateJournal();updateCameraControls();updateMusicControls(music.state());refreshRenderStatus();$('discoveryToast').hidden=true;if(opened)updatePortalIdentity(opened);updateHud();syncEquipment();minimap();if($('portal').open&&opened)renderQuest(opened,accessibleQuizOpen);if($('talkDialog').open){refreshConversationLanguage();syncDialogueMission()}if($('artWallDialog').open){renderReadOnlyFrame();syncArtRefreshButton()}}});
const surface=(key,vars)=>surfaceLabel(gameLocale.lang,key,vars);
const chrome=(key,vars)=>chromeText(gameLocale.lang,key,vars);
applyCityChrome(document,gameLocale.lang);
applySurfaceLocale(document,gameLocale.lang);
const ht=(key,vars)=>hudText(gameLocale.lang,key,vars),placeName=b=>b?(b.shop?shopName(b,gameLocale.lang):localizedBuildingName(b,gameLocale.lang)):'',districtName=id=>localizedDistrictName(id,gameLocale.lang)||districtDisplay[id]||'';
function localizedElement(id,text,lang=gameLocale.lang){const el=$(id);el.textContent=text;el.lang=lang;el.dir=lang==='ar'?'rtl':'ltr';return el}
function renderStatus(key){$('renderStatus').dataset.statusKey=key;refreshRenderStatus()}
function refreshRenderStatus(){const key=$('renderStatus').dataset.statusKey;if(key)localizedElement('renderStatus',ht(key))}
function updatePortalIdentity(b){localizedElement('buildingName',placeName(b));const role=inside?localizedResidentRole(inside.room.role,gameLocale.lang):{text:districtName(b.group),language:gameLocale.lang};localizedElement('buildingArea',role.text,role.language)}
const canvas=$('world'),overlay=$('labels'),map=$('map'),mc=map.getContext('2d'),lc=overlay.getContext('2d');
let premiumVisit=null,premiumHud=null,premiumFocusAt=-Infinity,premiumOldAria=null;
const archivesPbr=createArchivesPbrBridge({world:canvas,overlay,enabled:new URLSearchParams(location.search).get('render')==='archives-pbr'});
const museumPbr=createMuseumSession({canvas,enabled:new URLSearchParams(location.search).get('render')==='museum-pbr'});
// A legible morning on arrival; the same simulated day and night cycle continues.
const daylightTime=seconds=>cityLight(seconds+35);
const checkpointKey='culture-city-checkpoint-v1';let checkpointRaw=null;try{checkpointRaw=localStorage.getItem(checkpointKey)}catch{}const checkpoint=readCheckpoint(checkpointRaw),player=checkpoint.player,car=checkpoint.car;let driving=false,yaw=checkpoint.yaw,overview=false,target=null,opened=null,last=0,drag=null,gl=null,program=null,world=null,actor=null;
const keys=new Set(),brakePointers=new Set(),eagleFlapPointers=new Set(),jumpHoldPointers=new Set(),cameraPointers=new Map();
let localDraft=null,draftBuffer=null;
let jump=groundJump(),jumpBuffer=0;
let flight=restingFlight(),eagleEnergy=100;
let electricFlight=electricGround(),electricLaunch=null,flightTrial=flightTrialIdle();
const electricAirway=electricFlightCorridor(roads,blockedVehicle,worldGround);
let eagleEquipped=false;
try{eagleEquipped=readLocalEquipment(localStorage.getItem(equipmentKey)).eagleEquipped}catch{}
let intro=null,introCamera=null,film=null;
let wideView=false,interiorEye=true,streetEye=true,zoom=1,cameraZoom=1,streetCameraDistance=null,streetWalkDistance=null,lookElevation=null;
const SKY_ELEVATION=1.48;
const marketEntry=buildings.find(b=>b.id==='market');
let marketEntryOpen=0,marketEntryRequested=false;
const entranceStates=new Map();let entranceBuffer=null,entranceDirty=true,entryAssist=null,interiorDoorOpening=1,interiorDoorCutaway=false,entranceLodCell=null;
let placeCatalog=null;
const ids=buildings.map(b=>b.id),storageKey='culture-city-progress-v1';let raw=null;
try{raw=localStorage.getItem(storageKey)}catch{}
const progress=readProgress(raw,ids);let missionJournal=null;
const mysteryMemoryKey='culture-city-mystery-memory-v1';
let mysteryMemory=readMysteryMemory(null);try{mysteryMemory=readMysteryMemory(localStorage.getItem(mysteryMemoryKey))}catch{}
let neighborhoodMemory=readNeighborhoodMemory(null);try{neighborhoodMemory=readNeighborhoodMemory(localStorage.getItem(neighborhoodMemoryKey))}catch{}
let academyMemory=readAcademyMemory(null);try{academyMemory=readAcademyMemory(localStorage.getItem(academyMemoryKey))}catch{}
let discoveryToastTimer=0;
function showDiscovery(message,language='fr'){const toast=$('discoveryToast');clearTimeout(discoveryToastTimer);toast.hidden=false;toast.textContent=language!==gameLocale.lang&&language==='fr'?'FR · '+message:message;toast.lang=language;toast.dir=language==='ar'?'rtl':'ltr';discoveryToastTimer=setTimeout(()=>{toast.hidden=true;toast.textContent=''},4400);}
const artKey='culture-city-wall-art-v1';let rawArt=null;try{rawArt=localStorage.getItem(artKey)}catch{}const wallArt=readWallArt(rawArt,ids);
function saveArt(){try{localStorage.setItem(artKey,JSON.stringify(wallArt));return true}catch{return false}}
let waveCompleted=false;try{waveCompleted=localStorage.getItem(waveMission.storageKey)==='1'}catch{}
let suggestedPlace=null,inspection=null,inspectionZoom=1,inspectionBuffer=null,inspectionBounds=null;
const journeyKey='culture-city-journey-v1',narrativeSeenKey='culture-city-narrative-choice-v1';
let guidedJourney=null;
try{
 const query=new URLSearchParams(location.search),stored=localStorage.getItem(journeyKey),seen=localStorage.getItem(narrativeSeenKey)==='1';
 guidedJourney=narrativeInitialChoice({stored,seen,progress,embedded:query.get('embed')==='page',explicitPlace:query.has('place')||query.has('parcel')||query.has('journey')||query.has('film'),validRoutes:allLearningRoutes.map(j=>j.id)});
 if(guidedJourney===NARRATIVE_ID)localStorage.setItem(journeyKey,NARRATIVE_ID);
 localStorage.setItem(narrativeSeenKey,'1');
}catch{}
let activeJourney=guidedJourney,accessibleQuizOpen=false,screenActive=false,screenExpanded=false,parentPaused=false;
let playerLocomotion=null;
const footScope=()=>inside?inside.b.id+':'+inside.room.zone:'world';
let carry=0,walkX=0,walkZ=0,heading=0,cameraDt=0,qualityMode='auto',renderScale=1,meanMs=16.7,qualityElapsed=0,hudAt=-1,locations=null;
let qualityFps=null,qualitySampleFrames=0,qualitySampleMs=0;
let marketScreens=null,ambience=null,audioAt=-1,genesisRenderer=null,genesisQueue=[];
const luxuryLandmarks=urbanLandmarks(districts,bounds);
let artWallRows=[],artWallVisibleRows=[],artWallPageIndex=0,artRailTransition=null,artWallImages=new Map(),artWallState='idle',lastArtRead=0,artDialogSignature='',artExpiryTimer=0,artTrigger='artWallButton';
// Geometry-only environments and older hosts without matchMedia use the static gallery.
const artRailMotionQuery=typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:true};
const neltudExhibits=createNeltudExhibition({onBuy:row=>openCityCommerce('buy',artTrigger,row)});
let renderedArtFrames=null,artFrameSelection=null,artFrameTimer=0,artRefreshTimer=0;
function currentArtFrame(){
 if(!gl||!program||!inside||inside.stair||screenActive||inspection||overview||wideView||gameplayPaused()||isAirborne(jump))return null;
 const rows=inside.b.id==='market'?artWallVisibleRows:neltudExhibits.wallRows();
 return selectRenderedArtFrame({room:inside.room,player,yaw,rows,rendered:renderedArtFrames});
}
function renderReadOnlyFrame(){
 const panel=$('artFrameSelected'),image=$('artFrameImage'),view=readableFrame(artFrameSelection),lang=gameLocale.lang;
 clearTimeout(artFrameTimer);artFrameTimer=0;
 panel.hidden=!view;if(!view){image.hidden=true;image.removeAttribute('src');delete image.dataset.failedSource;$('artFrameProvenance').removeAttribute('href');return;}
 panel.lang=lang;panel.dir=lang==='ar'?'rtl':'ltr';
 $('artFrameTitle').textContent=view.title;$('artFrameIdentity').textContent=view.identifier+(view.artist?' · '+view.artist:'')+(view.listingId?' · #'+view.listingId:'');
 $('artFrameState').textContent=frameText(lang,view.status);
 const notes=$('artFramePhysical'),status={'physical-sold':'sold','physical-excluded':'excluded','physical-destroyed':'destroyed'}[view.physical];notes.hidden=!status;notes.textContent=status?frameText(lang,status):'';
 const link=$('artFrameProvenance');link.href=view.source;link.textContent=frameText(lang,'source');
 image.alt=view.title;image.hidden=!view.image||image.dataset.failedSource===view.image;image.onerror=()=>{image.dataset.failedSource=image.getAttribute('src')||'';image.hidden=true};if(view.image&&image.getAttribute('src')!==view.image){delete image.dataset.failedSource;image.setAttribute('src',view.image)}else if(!view.image)image.removeAttribute('src');
 if(view.status==='verified'&&view.deadline)artFrameTimer=setTimeout(renderReadOnlyFrame,Math.max(1,view.deadline-Date.now()));
}
function syncArtRefreshButton(){
 const b=$('artWallRefresh'),loading=artWallState==='loading',state=artRefreshAvailability(loading,lastArtRead),lang=gameLocale.lang;
 clearTimeout(artRefreshTimer);artRefreshTimer=0;
 b.disabled=state.disabled;b.lang=lang;b.dir=lang==='ar'?'rtl':'ltr';
 b.textContent=frameText(lang,loading?'refreshing':state.remaining?'refreshWait':'refresh',{n:state.seconds});
 if(!loading&&state.remaining&&$('artWallDialog').open)artRefreshTimer=setTimeout(syncArtRefreshButton,Math.min(1000,state.remaining));
}
function updateArtDialog(){
 renderReadOnlyFrame();syncArtRefreshButton();
 const fresh=artWallRows.filter(row=>activeArtRow(row));artDialogSignature=fresh.map(row=>row.listingId).join(',');
 clearTimeout(artExpiryTimer);artExpiryTimer=0;
 if($('artWallDialog').open&&fresh.length)artExpiryTimer=setTimeout(updateArtDialog,Math.max(1,Math.min(...fresh.map(row=>row.checkedAt))+ART_AGE_MS+1-Date.now()));
 const items=$('artWallItems'),focusLost=items.contains(document.activeElement);items.replaceChildren();
 const page=artWallPage(fresh,$('artBudget').value,artWallPageIndex);
 artWallPageIndex=page.page;artWallVisibleRows=page.rows;const matches=page.rows;
 $('artWallPrev').disabled=page.page===0;$('artWallNext').disabled=page.page+1>=page.pages;
 $('artWallPage').textContent=page.pages?'Page '+(page.page+1)+' / '+page.pages+' · '+page.total+' annonce(s)':'Aucune page';
 $('artBudget').setAttribute('aria-invalid',String(page.invalid));
 const budget=$('artBudget').value.trim(),partial=artWallState==='partial'?' · inventaire partiel':'';
 $('artWallStatus').textContent=artWallState==='loading'?'Vérification…':artWallState==='error'?'Catalogue momentanément indisponible.':fresh.length?(fresh.length===1?'1 annonce vérifiée':fresh.length+' annonces vérifiées')+' · prix à revérifier'+partial:artWallRows.length?'Vérification expirée. Actualise.':artWallState==='partial'?'Inventaire partiel · aucune annonce vérifiée dans ce rayon.':'Aucune annonce vérifiée dans ce rayon.';
 if(page.invalid){$('artWallStatus').textContent='Montant invalide. Saisis jusqu’à 18 décimales, par exemple 0,25.';if(focusLost)$('artBudget').focus();return}
 if(budget&&fresh.length)$('artWallStatus').textContent=(page.total?page.total+' / '+fresh.length+' dans le budget · prix à revérifier':'Aucune œuvre dans ce budget parmi les annonces affichées.')+partial;
 for(const row of matches){const card=document.createElement('article');
  if(row.image){const img=document.createElement('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=row.image;card.append(img)}
  const item=document.createElement('a');item.href='https://explorer.multiversx.com/nfts/'+encodeURIComponent(row.identifier);item.target='_blank';item.rel='noopener noreferrer';item.textContent=row.title+' · '+row.priceEgld+' EGLD ↗';
  const offer=document.createElement('a');offer.href=gameLocale.href('/marketplace/?view=page&network=multiversx&cityListing='+encodeURIComponent(row.listingId+'.'+row.identifier)+'#xa-market-live-shelf');offer.target='_blank';offer.rel='noopener noreferrer';offer.textContent='Vérifier et acheter · '+row.identifier+(pageEmbed?' ↗':'');
  offer.onclick=event=>{if(!activeArtRow(row)){event.preventDefault();updateArtDialog();return}if(!pageEmbed){event.preventDefault();openCityCommerce('buy',artTrigger,row)}};
  card.append(item,offer);items.append(card);
 }
 if(focusLost&&$('artWallDialog').open)$('artWallRefresh').focus({preventScroll:true});
}
async function refreshArtWall(){
 if(artRefreshAvailability(artWallState==='loading',lastArtRead).disabled){syncArtRefreshButton();return;}
 lastArtRead=Date.now();artWallState='loading';artWallRows=[];artWallVisibleRows=[];artWallPageIndex=0;artWallImages.clear();$('artWallRefresh').disabled=true;updateArtDialog();
 try{const {readLiveMarketplaceListings}=await import('./verified-marketplace.mjs');const result=await readLiveMarketplaceListings({request:(url,opts)=>fetch(url,{...opts,credentials:'omit',referrerPolicy:'no-referrer'})});artWallRows=selectArtRows(result.listings,Date.now(),20);artWallState=result.limited?'partial':'ready';
 for(const row of artWallRows)if(row.image){const img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.src=row.image;artWallImages.set(row.listingId,img)}
 }catch{artWallState='error'}finally{updateArtDialog()}
}
function openArtDialog(trigger,frame=null){
 if($('artWallDialog').open||moduleHost.active||screenActive||inspection||opened||parentPaused||inside?.stair||driving||flying(flight)||recovery)return false;
 artTrigger=trigger;artFrameSelection=frame;clear();$('artWallDialog').showModal();updateArtDialog();neltudExhibits.open(inside?.room.id||'market');
 if(frame)$('artFrameTitle').focus({preventScroll:true});
 if(artWallState==='idle'||!artWallRows.some(row=>activeArtRow(row)))void refreshArtWall();
 return true;
}
function showArtWall(){if(!inside||inside.stair||!artWallFrames(inside.room).length||gameplayPaused())return;openArtDialog('artWallButton')}

// Keep legacy market terminals quote-free; separate street panels consume only published snapshots.
const marketRows=Object.freeze({}),streetInformation=createStreetInformation({hidden:()=>document.hidden});
let modulePurpose=Object.freeze({});
void import('./verified-module-purpose.mjs').then(({MODULE_PURPOSE})=>{if(MODULE_PURPOSE&&typeof MODULE_PURPOSE==='object'){modulePurpose=MODULE_PURPOSE;if(!$('city-directory').hidden)directory();if(opened)updatePortalModuleText(opened,accessibleQuizOpen);}}).catch(()=>{});
const moduleLabels=Object.freeze({
 fr:['À faire ici : ','Terminal vert (E). ','Terminal · aucune transaction automatique.','Intérieur','RDC','Étage 1'],
 en:['What to do here: ','Green terminal (E). ','Terminal · no automatic transaction.','Interior','Ground floor','Floor 1'],
 es:['Qué hacer aquí: ','Terminal verde (E). ','Terminal · ninguna transacción automática.','Interior','Planta baja','Planta 1'],
 de:['Hier möglich: ','Grünes Terminal (E). ','Terminal · keine automatische Transaktion.','Innenraum','Erdgeschoss','Etage 1'],
 ru:['Что делать здесь: ','Зелёный терминал (E). ','Терминал · без автоматических транзакций.','Интерьер','Первый этаж','Второй этаж'],
 uk:['Що робити тут: ','Зелений термінал (E). ','Термінал · без автоматичних транзакцій.','Інтер’єр','Перший поверх','Другий поверх'],
 zh:['在此可以：','绿色终端（E）。','终端 · 不会自动交易。','室内','首层','二层'],
 ar:['ما يمكنك فعله هنا: ','المحطة الخضراء (E). ','المحطة · لا معاملات تلقائية.','الداخل','الطابق الأرضي','الطابق الأول'],
});
const markModule=(el,lang='fr')=>{if(el){el.lang=lang;el.dir=lang==='ar'?'rtl':'ltr'}};
const guidanceFor=b=>{
 if(!b)return null;const guide=moduleGuidance(buildings,b.id,modulePurpose);if(!guide)return null;
 const row=Object.hasOwn(modulePurpose,b.id)?modulePurpose[b.id]:null,localized=guide.editorial?localizedPurpose(row,b.id,gameLocale.lang):null;
 return localized?{...guide,action:localized.purpose,limit:localized.warning,locale:localized.locale}:{...guide,locale:'fr'};
};
function updatePortalModuleText(b,quizOnly=false){if(!b||quizOnly)return;const guide=guidanceFor(b),el=$('portalText'),lang=guide?.locale||'fr',labels=moduleLabels[lang];
 el.textContent=guide?labels[0]+guide.action+'. '+guide.limit+' '+labels[2]:inside?inside.room.desk+' · Accède au module sans transaction automatique.':'Entre dans le bâtiment en 3D ou ouvre le module xArtists.';markModule(el,lang);
}
function displayRoomTitle(room,b){return room?.zone==='hall'?localizedHallTitle(room.title,b.id,gameLocale.lang):{title:room?.title||'',locale:'fr'}}

function updateStreetInformation(panels){
 const info=$('street-info'),readout=$('street-readout');
 if(!info||!readout)return;
 info.hidden=!panels.length;
 const types=[...new Set(panels.map(panel=>panel.street))];
 const text=types.map(type=>streetInformationText(panels.find(p=>p.street===type)?.content||streetInformationContent(type,streetInformation.state))).join(' | ');
 setSurface(readout,text?originalSurface(text):surface('noStreetData'));
 const action=$('street-action'),summary=info.querySelector('summary'),insideData=panels.some(panel=>panel.interiorData),guidance=insideData?guidanceFor(inside?.b):null;
 setSurface(summary,surface(insideData?'placeData':'panels'));
 if(action){action.hidden=!guidance;const labels=moduleLabels[guidance?.locale||'fr'],label=guidance?labels[0]+guidance.action+' · '+labels[1]+guidance.limit:'';if(action.textContent!==label)action.textContent=label;markModule(action,guidance?.locale);}
 for(const a of info.querySelectorAll('[data-street-source]'))a.hidden=!types.includes(a.dataset.streetSource);
}
function updateMarketReadout(panels){
 const info=$('market-info'),readout=$('market-readout');
 if(!info||!readout)return;
 info.hidden=!panels.length;
 const symbols=[...new Set(panels.map(p=>p.symbol))];
 setSurface(readout,symbols.length?surface('marketSymbols',{symbols}):surface('noMarketData'));
}
function drawMarketScreens(v,p,eye){
 renderedArtFrames=null;
 canvas.dataset.exteriorSignageVisible='';
 neltudExhibits.sync(inside?.room.id);
 if(!marketScreens||screenActive||inspection){updateMarketReadout([]);updateStreetInformation([]);canvas.dataset.streetPanelCount='0';canvas.dataset.interiorPanelCount='0';return;}
 const places=inside?[inside.b]:buildings.filter(b=>Math.hypot(b.x-player.x,b.z-player.z)<45);
 const panels=places.flatMap(b=>{const symbol=marketSymbol(b),rect=inside?interiorScreen(b,inside.room):facadeScreen(b);return symbol&&rect?[{symbol,rect,buildingId:b.id}]:[]});
 updateMarketReadout(panels);
 const exhibitRows=neltudExhibits.wallRows();
 const frameNow=Date.now(),marketGallery=inside?.b.id==='market';
 const rail=advanceArtRail(artRailTransition,artWallVisibleRows,frameNow,marketGallery&&!$('artWallDialog').open,artRailMotionQuery.matches);
 artRailTransition=rail.transition;
 const frameRects=inside?artWallFrames(inside.room):[];
 const visibleRects=marketGallery?artRailFrames(frameRects,rail.progress,rail.direction):frameRects;
 const art=inside?visibleRects.map((rect,i)=>inside.b.id==='market'?({symbol:'art-'+i,rect,art:true,row:artWallVisibleRows[i],image:artWallImages.get(artWallVisibleRows[i]?.listingId),state:artWallState}):({symbol:'art-'+i,rect,catalog:true,row:exhibitRows[i],image:neltudExhibits.imageFor(exhibitRows[i]),state:neltudExhibits.state()})):[];
 const interiorData=inside?interiorInformationPanel(inside.b,inside.room):null;
 const street=inside?(interiorData?[interiorData]:[]):streetInformationPanels(places,player);
 if(street.length)void streetInformation.refresh();
 const streetContents=new Map();for(const panel of street){if(panel.interiorData){panel.content=interiorInformationContent(panel,streetInformation.state);continue;}if(!streetContents.has(panel.street))streetContents.set(panel.street,streetInformationContent(panel.street,streetInformation.state));panel.content=streetContents.get(panel.street);}
 updateStreetInformation(street);
 // A street panel replaces a legacy façade sign on the same building only. Interiors retain their existing gate.
 const legacy=inside?panels:panels.filter(panel=>!streetInformationKind({id:panel.buildingId}));
 const signs=inside||overview?[]:exteriorSignagePanels(buildings,shoppingSites,eye,b=>{
  const id=b.service||b.id,info=localizedPlaceInfo(placeInformation(placeCatalog,id),id,gameLocale.lang);
  return {name:placeName(b),subtitle:districtName(b.group)||moduleLocaleLabels(gameLocale.lang).context,caption:info?.title||moduleLocaleLabels(gameLocale.lang).context};
 });
 if(!legacy.length&&!art.length&&!street.length&&!signs.length){canvas.dataset.streetPanelCount='0';canvas.dataset.interiorPanelCount='0';return;}
 try{const renderedSigns=[],drawnFrames=[];const count=String(marketScreens.draw({panels:[...legacy,...art,...street,...signs],rows:marketRows,v,p,eye,now:frameNow,onDraw:panel=>{
  if(inside&&panel.row&&(!marketGallery||!rail.transition)&&(panel.art||panel.catalog))drawnFrames.push({rect:panel.rect,row:panel.row,kind:panel.art?'verified':'archive'});
  if(!panel.signage)return;
  const r=panel.rect,d=r.facing===-1?-1:1,x=r.x-d*r.w/2,X=r.x+d*r.w/2,y=r.y,Y=r.y+r.h;
  if(projectScreen([[x,Y,r.z],[X,Y,r.z],[X,y,r.z],[x,y,r.z]],v,p,canvas.width,canvas.height))renderedSigns.push(panel.symbol);
 }})||0);if(inside&&drawnFrames.length)renderedArtFrames={room:inside.room,frames:drawnFrames,at:frameNow};canvas.dataset.exteriorSignageVisible=renderedSigns.join(',');canvas.dataset.streetPanelCount=inside?'0':count;canvas.dataset.interiorPanelCount=inside?count:'0'}catch{marketScreens=null;canvas.dataset.streetPanelCount='0';canvas.dataset.interiorPanelCount='0';updateMarketReadout([]);updateStreetInformation([])}
 finally{gl.useProgram(program)}
}
let recovery=null,brakeNoticeUntil=0;
let roadCondition={car:100,person:100},roadHit=null,carHitAt=-10,footHitAt=-10,stumbleUntil=0;
const recoilingCitizens=new Map();
let neighborhoodLife,activeResidentPanel;
let crowd,crowdTime=null,crowdPose=[];
const museumEntrance=buildings.find(b=>b.id==='museum')?.door;
let streetTraffic=null,trafficMode='auto',wheelSurfaceFX=null;
let practiceBall=resetPracticeBall(blocked),practiceChallenge=newPracticeChallenge();
let mallDestination='GH-04',mallNav=[],mallNavAt=-Infinity,mallOrigin=null;
function mallNavigation(force=false){if(!inside?.room.mallScene){mallNav=[];return;}if(force||!mallOrigin||elapsed-mallNavAt>.7&&Math.hypot(player.x-mallOrigin.x,player.z-mallOrigin.z)>1){mallNav=mallPath(inside.room,player,mallDestination);mallOrigin={x:player.x,z:player.z};mallNavAt=elapsed;}}
let inside=null,interiorBuffer=null,ceilingBuffer=null,ceilingRoom=null,museumDoorBuffer=null,elapsed=0,activeQuest=null,route=[],routeOrigin=null,routeId=null,routeVehicle=false,lastRoute=-10,lastSave=0;
let cityGPS=null;
function saveCheckpoint(){if(electricInFlight(electricFlight))return;try{const p=inside?inside.returnPos:player,saved=saveAntibesPosition(p,antibesState);localStorage.setItem(checkpointKey,JSON.stringify({player:saved.legacy,car:{...car,speed:0},yaw:inside?inside.yaw:yaw}));if(saved.territory)localStorage.setItem(ANTIBES_CHECKPOINT_KEY,JSON.stringify(saved.territory));else if(!antibesLoading)localStorage.removeItem(ANTIBES_CHECKPOINT_KEY)}catch{}}
let exitGuideCache=null;
function currentExitGuide(){
 const visualDestination=cityGPS?.selected()||target;
 if(!inside||!visualDestination||inside.b.id===visualDestination.id||inside.b.id==='recovery-clinic'||inspection||screenActive||!gl||!program){exitGuideCache=null;return null;}
 const model=inside.stair?.plan||inside.room,now=elapsed,origin=exitGuideCache?.origin;
 const same=exitGuideCache?.model===model;
 if(same&&(now-exitGuideCache.at<.5||Math.hypot(player.x-origin.x,player.z-origin.z)<.55))return exitGuideCache.guide;
 const previous=same?exitGuideCache.guide:null;
 const guide=inside.stair?connectorExitGuide(model,player,previous):roomExitGuide(model,player,previous);
 exitGuideCache={model,origin:{x:player.x,z:player.z},at:now,guide};return guide;
}
let terminalGuideCache=null;
function terminalGuideLabel(){
 if(!inside?.room.wallScreen||inside.stair||inside.room.mallScene||inspection||screenActive||!gl||!program){terminalGuideCache=null;return ''}
 const model=inside.room,now=elapsed,origin=terminalGuideCache?.origin,same=terminalGuideCache?.model===model;
 if(!same||(now-terminalGuideCache.at>=.5&&Math.hypot(player.x-origin.x,player.z-origin.z)>=.45)){
  const guide=roomTerminalGuide(model,player,same?terminalGuideCache.guide:null);
  terminalGuideCache={model,origin:{x:player.x,z:player.z},at:now,guide};
 }
 return localizedIndoorCue(indoorTerminalCue(terminalGuideCache.guide,player,yaw),gameLocale.lang);
}
function exitGuideLabel(){const guide=currentExitGuide();return guide?localizedIndoorCue(indoorExitCue(guide,player,yaw),gameLocale.lang):'';}
function drawExitPath(ctx,X,Z,transform=p=>p){
 const guide=currentExitGuide();if(!guide?.path||guide.path.length<2)return;
 ctx.save();ctx.strokeStyle='#e1ff9d';ctx.lineWidth=2;ctx.lineJoin='round';ctx.beginPath();
 guide.path.forEach((v,i)=>{const p=transform(v);if(i)ctx.lineTo(X(p.x),Z(p.z));else ctx.moveTo(X(p.x),Z(p.z))});
 ctx.stroke();ctx.restore();
}
function refreshRoute(force=false){
 if(!target||inside){route=[];routeId=null;return}
 const changed=target.id!==routeId||driving!==routeVehicle;
 if(force||changed||(!routeOrigin||Math.hypot(player.x-routeOrigin.x,player.z-routeOrigin.z)>3)&&elapsed-lastRoute>.6){
  const urban=(a,d,v)=>!v&&antibesState?.active?routeAntibes(a,d===target.door?target:{id:'lunar-seam',door:d},antibesState,blocked,findRoute):findRoute(a,d,v);
  route=lunarRoute(player,target,driving,blocked,urban)??urban(player,target.door,driving);routeOrigin={...player};routeId=target.id;routeVehicle=driving;lastRoute=elapsed
 }
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress))}catch{}refreshArtxLedger();}
const pageEmbed=typeof window!=='undefined'&&window.parent!==window&&new URLSearchParams(window.location.search).get('embed')==='page';
function placeUrl(b){return '/game/?place='+encodeURIComponent(b.id)+(pageEmbed?'&embed=page':routeFromPage(guidedJourney,b.id)?'&journey='+encodeURIComponent(guidedJourney):'')}
function syncPlace(b){history.replaceState(null,'',gameLocale.href(b?placeUrl(b):pageEmbed?'/game/?embed=page':'/game/'))}
function openGalleryWorkshop(){
 if(!inside||inside.stair||gameplayPaused())return false;
 const t=galleryWorkshopTarget(buildings,inside.b.id);
 if(!t)return false;
 if(pageEmbed)return openNativeService(buildings.find(b=>b.id===t.id));
 return moduleHost.open(t);
}
function openNativeService(b){if(!pageEmbed)return false;saveCheckpoint();window.parent.postMessage({type:'xa:open-spatial-service',id:b.serviceId||b.id},window.location.origin);return true}
function syncRoom(){if(inside&&inside.room.zone!=='hall')history.replaceState(null,'',placeUrl(inside.b)+'&room='+inside.room.zone)}
function interiorScene(room,b){
 if(b.id==='recovery-clinic')return addRecoveryRoom(mesh());
 if(!inside?.museum)return interiorGeometry(room,b);
 const m=mesh();
 for(const frame of Object.values(inside.museum.rooms))appendMuseumMesh(m,interiorGeometry({...frame.room,continuous:true},b),frame);
 addMuseumConnectors(m,inside.museum);return m;
}
function beginStair(plan){
 if(!inside?.museum||inside.stair)return false;
 const zone=inside.room.zone,frame=inside.museum.rooms[zone],p=toMuseum(frame,player);
 if(!plan.vestibules.some(v=>v.zone===zone)||!connectorWalkable(plan,p.x,p.z))return false;
 inside.stair={plan,from:zone,origin:{x:p.x,z:p.z},hasLeft:false};Object.assign(player,{x:p.x,z:p.z});
 const c=Math.cos(frame.turn),q=Math.sin(frame.turn),vx=walkX,vz=walkZ;
 walkX=c*vx-q*vz;walkZ=q*vx+c*vz;yaw-=frame.turn;heading+=frame.turn;
 wideView=false;activeQuest=null;updateCameraControls();updateHud();return true;
}
function finishStair(zone){
 if(!inside?.stair||!inside.museum)return false;
 const frame=inside.museum.rooms[zone],p=fromMuseum(frame,player);
 if(insideBlocked(frame.room,p.x,p.z))return false;
 inside.room=frame.room;inside.stair=null;Object.assign(player,{x:p.x,z:p.z});
 const c=Math.cos(frame.turn),q=Math.sin(frame.turn),vx=walkX,vz=walkZ;
 walkX=c*vx+q*vz;walkZ=-q*vx+c*vz;yaw+=frame.turn;heading-=frame.turn;activeQuest=null;
 syncPlace(inside.b);syncRoom();updateJournal();updateCameraControls();updateHud();if(artWallFrames(inside.room).length)void refreshArtWall();return true;
}
function advanceStair(dx,dz){
 const t=inside.stair;Object.assign(player,connectorMove(t.plan,player,dx,dz));
 if(Math.hypot(player.x-t.origin.x,player.z-t.origin.z)>1.4)t.hasLeft=true;
 if(t.hasLeft){const zone=connectorLanding(inside.museum,t.plan,player);if(zone)finishStair(zone)}
}
function doorKey(room,portal){return innerDoorKey(room,portal)}
function museumDoorStatus(room,portal){return inside?.doors?.[doorKey(room,portal)]}
function tickMuseumDoors(dt){
 if(!inside?.doors||inside.retail)return;
 const room=inside.room,near=!inside.stair&&!isAirborne(jump)?innerDoorNear(room,player,!!inside.museum):null;
 const frames=inside.museum?Object.values(inside.museum.rooms).map(f=>f.room):[room];
 for(const r of frames)for(const p of r.portals||[]){
  const key=doorKey(r,p),before=inside.doors[key]?.opening||0;
  const target=(!inside.stair&&r.zone===room.zone&&(near?.to===p.to||inside.portalAssist?.portal?.to===p.to))
   ||(inside.stair&&(r.zone==='hall'&&p.to===inside.stair.plan.zone||r.zone===inside.stair.plan.zone&&p.to==='hall'));
  const next=innerDoorOpening(before,dt,target,reducedFX);
  if(next!==before){inside.doors[key]={opening:next};inside.doorsDirty=true;}
 }
}
function drawMuseumDoors(){
 if(!inside?.doors||inside.retail)return;
 if(inside.doorsDirty||!museumDoorBuffer){
  const m=mesh(),frames=inside.museum?Object.values(inside.museum.rooms):[{room:inside.room}];
  for(const frame of frames)for(const portal of frame.room.portals||[]){
   const local=mesh();addInnerDoorLeaves(local,frame.room,portal,museumDoorStatus(frame.room,portal)?.opening??0,!!inside.museum);
   if(inside.museum)appendMuseumMesh(m,local,frame);else appendMuseumMesh(m,local,{x:0,y:0,z:0,turn:0});
  }
  if(museumDoorBuffer)update(museumDoorBuffer,m,gl.DYNAMIC_DRAW);
  else museumDoorBuffer=upload(m,gl.DYNAMIC_DRAW);
  inside.doorsDirty=false;
 }
 drawMesh(museumDoorBuffer);
}
function advanceMuseumRoom(dx,dz){
 const room=inside.room,proposed={x:player.x+dx,z:player.z+dz},continuous=!!inside.museum;
 if(isAirborne(jump)){Object.assign(player,insideMove(room,player,dx,dz));return;}
 const portal=continuous?museumPortalForStep(room,proposed):innerDoorNear(room,proposed);
 if(!portal){Object.assign(player,insideMove(room,player,dx,dz));return}
 const {point,crosses,offset}=innerDoorStep(room,portal,player,proposed,museumDoorStatus(room,portal)?.opening??0,continuous);
 if(crosses){
  if(continuous){const link=inside.museum.links[room.zone==='hall'?portal.to:room.zone];
   if(link&&beginStair(link)){inside.portalAssist=null;return;}
  }else{
   const next=innerDoorArrival(inside.b,room,portal,offset);
   if(next){const assisted=!!inside.portalAssist;
    if(gl&&interiorBuffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(interiorBuffer[k]);
    inside.room=next.room;inside.portalAssist=null;inside.doorsDirty=true;activeQuest=null;Object.assign(player,next.spawn);
    inside.doors[doorKey(next.room,next.portal)]={opening:1};yaw+=Math.PI;heading+=Math.PI;walkX=-walkX;walkZ=-walkZ;wideView=false;lookElevation=null;updateCameraControls();
    if(assisted){walkX=walkZ=0;}if(gl&&program)interiorBuffer=upload(interiorGeometry(next.room,inside.b),gl.STATIC_DRAW);
    syncPlace(inside.b);syncRoom();updateJournal();updateHud();if(artWallFrames(next.room).length)void refreshArtWall();return;
   }
  }
 }
 Object.assign(player,insideMove(room,player,point.x-player.x,point.z-player.z));
}
function enterInterior(b,zone='hall',returnPos={...player},retail=null,walking=null){
 if(inside||flying(flight)||electricInFlight(electricFlight))return;
 const access=b; if(b.gate)b=buildings.find(item=>item.id===b.id);
 inside={b,access,retail,room:retail?shoppingRoom(retail,roomFor(b,'hall')):roomFor(b,zone),returnPos,yaw,overview,streetWide:wideView,museum:!retail&&gl&&program?museumWorld(b):null,stair:null,doors:Object.create(null),doorsDirty:true};
 driving=false;car.speed=0;interiorDoorOpening=1;saveCheckpoint();
 if(walking&&inside.room.exit){Object.assign(player,{x:walking.offset,z:inside.room.exit.z-.18});if(access.gate){yaw-=gateYaw(access);heading-=gateYaw(access);const v=gateVectorLocal(access,walkX,walkZ);walkX=v.x;walkZ=v.z;}}else{Object.assign(player,inside.room.entry);yaw=.01;}overview=false;wideView=false;lookElevation=null;
 const newlyDiscovered=!retail&&!progress.visited.includes(b.id);
 if(!retail)visit(progress,b.id,ids);save();updateJournal();directory();
 if(newlyDiscovered)showDiscovery(ht('added',{place:placeName(b)}),gameLocale.lang);
 if(gl&&program&&!(retail?.id==='book-hall'&&premiumVisit?.active))interiorBuffer=upload(interiorScene(inside.room,b),gl.STATIC_DRAW);
 if($('portal').open)$('portal').close();if(!retail){syncPlace(b);syncRoom()}$('overview').disabled=true;$('vehicle').disabled=true;updateCameraControls();$('leaveBuilding').hidden=false;
 if(!walking||walking.assisted)clear();else{jump=groundJump();jumpBuffer=0;entryAssist=null;}updateHud();
 // A deep-linked room or a completed doorway crossing must publish its map
 // with the accepted position and room HUD, not after the next 3D draw.
 if(!inside.room.mallScene)minimap();
 if(artWallFrames(inside.room).length)void refreshArtWall();
}
function enterLunarTower(t){
 if(!t||inside||driving||flying(flight)||!gl||!program)return false;
 const room=lunarRoom(t,0);if(!room)return false;
 inside={b:t,access:t,room,returnPos:lunarReturn(t),yaw:0,overview:false,stair:null,doors:null};
 Object.assign(player,room.entry);yaw=.01;heading=0;overview=false;lookElevation=null;clear();
 target=null;refreshRoute(true);saveCheckpoint();interiorBuffer=upload(interiorScene(room,t),gl.STATIC_DRAW);
 $('overview').disabled=true;$('vehicle').disabled=true;$('leaveBuilding').hidden=false;
 syncPlace(t);updateCameraControls();updateHud();minimap();return true;
}
function changeLunarFloor(){
 if(!inside?.room.lunarScene||!lunarFloorAction(inside.room,player))return false;
 const room=lunarRoom(inside.b,inside.room.floor?0:1);
 if(gl&&interiorBuffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(interiorBuffer[k]);
 inside.room=room;Object.assign(player,{x:room.portals[0].x,z:room.portals[0].z});
 interiorBuffer=upload(interiorScene(room,inside.b),gl.STATIC_DRAW);
 yaw=Math.PI;heading=Math.PI;clear();lookElevation=null;syncPlace(inside.b);syncRoom();updateHud();minimap();return true;
}
// The city retains all movement, return position, route and progress authority.
// Asset failure leaves the player outside: never show the rejected legacy room
// as though it were the new premium room.
function premiumPose(){return {player:{x:player.x,z:player.z},yaw,pitch:lookElevation??0,jump:jump.height,scale:renderScale};}
function activePremiumRoom(){return !!premiumVisit?.active&&bookshopRole(inside?.room);}
function closePremiumView(){
 const prior=inside?.premiumOldEye;
 premiumHud?.dispose();premiumHud=null;premiumVisit?.leave();premiumFocusAt=-Infinity;delete canvas.dataset.premiumRoom;if(premiumOldAria!==null){canvas.setAttribute('aria-label',premiumOldAria);premiumOldAria=null;}
 if(typeof prior==='boolean')interiorEye=prior;
}
function beginPremiumBookshop(site){
 // Lazy controller: no asset/scene state before actual native retail entry.
 premiumVisit??=createPremiumVisit();
 if(premiumVisit.pending)return true;
 const service=buildings.find(b=>b.id===site.service);
 if(!service||site.id!==BOOKSHOP_ID||!gl||!program)return false;
 clear();showDiscovery(premiumCopy('loading',gameLocale.lang),gameLocale.lang);
 void premiumVisit.request({
  prepare:async()=>{
   const r=shoppingRoom(site,roomFor(service,'hall'));
   if(!premiumRoomValid(r))throw Error('Premium room authority mismatch');
   const {createPremiumBookshopView}=await import('./premium-bookshop/premium.bundle.mjs');
   return createPremiumBookshopView({room:r,stage:canvas.closest('.stage'),quality:qualityMode,onLost:()=>{
    if(activePremiumRoom()){leaveInterior(false);showDiscovery(premiumCopy('unavailable',gameLocale.lang),gameLocale.lang);}
   }});
  },
  eligible:()=>!inside&&!driving&&!flying(flight)&&!electricInFlight(electricFlight)&&!recovery&&!isAirborne(jump)&&!gameplayPaused()&&nearbyShopping(player)?.id===site.id,
  commit:view=>{
   const prior=interiorEye;
   // Same canonical entry as the existing walk-in shop and same street return.
   if(target?.shop&&target.id===site.id){target=null;refreshRoute(true);}
   enterInterior({...service,name:site.name,color:site.color},'hall',{...site.door},site);
   if(!bookshopRole(inside?.room))return false;
   inside.premiumOldEye=prior;inside.bookshopState=newBookshopState();
   interiorEye=true;wideView=false;overview=false;yaw=PREMIUM_ENTRY_VIEW.yaw;lookElevation=PREMIUM_ENTRY_VIEW.pitch;
   premiumOldAria=canvas.getAttribute('aria-label')||'';canvas.setAttribute('aria-label',premiumCopy('explore',gameLocale.lang));view.mount();premiumHud=mountPremiumHud({stage:canvas.closest('.stage'),onAction:()=>enter(),onExit:()=>{if(activePremiumRoom()&&!gameplayPaused())leaveInterior(false);},lang:()=>gameLocale.lang});
   updateCameraControls();premiumHud.update(null,inside.bookshopState);
   if(!view.render(premiumPose()))throw Error('Premium first frame unavailable');
   return true;
  },
  failure:()=>{if(bookshopRole(inside?.room))leaveInterior(false);else closePremiumView();showDiscovery(premiumCopy('unavailable',gameLocale.lang),gameLocale.lang);}
 });
 return true;
}
function renderPremiumBookshop(){
 if(!activePremiumRoom())return false;
 try{
  const v=premiumVisit.active,pose=premiumPose();
  if(!v.render(pose))throw Error('Premium render unavailable');
  const now=performance.now();if(now-premiumFocusAt>=100){premiumFocusAt=now;const focus=focusAction(inside.room,player,v.hit(pose),v.residentPose());premiumHud?.update(focus,inside.bookshopState);}
  canvas.dataset.premiumRoom='book-hall';canvas.dataset.cameraMode='eyes';canvas.dataset.cameraElevation=String((lookElevation??0)*180/Math.PI);
  return true;
 }catch(error){leaveInterior(false);showDiscovery(premiumCopy('unavailable',gameLocale.lang),gameLocale.lang);return false;}
}
function interactPremiumBookshop(){
 if(!activePremiumRoom()||gameplayPaused())return false;
 const a=focusAction(inside.room,player,premiumVisit.active.hit(premiumPose()),premiumVisit.active.residentPose());
 if(a?.type==='exit'){leaveInterior(false);return true;}
 if(a?.type==='terminal'){
  // User explicitly chose the existing canonical service; never a demo sale or XP.
  const t=moduleTarget(buildings,inside.b.id);if(!t||t.id!=='editions')return false;
  return openNativeService(inside.b)||moduleHost.open(t);
 }
 if(a?.type==='resident'){if(!premiumVisit.active.greet(a.distance))return false;premiumHud?.message(premiumCopy('clue',gameLocale.lang));return true;}
 if(a?.type==='object'){
  const r=performEditorial(inside.room,player,a,inside.bookshopState,gameLocale.lang);
  if(!r)return false;inside.bookshopState=r.state;premiumVisit.active.setEditorialState(r.state);
  premiumHud?.message(r.description+' · '+r.feedback);premiumHud?.update(a,r.state);return true;
 }
 return false;
}
function enterShopping(site){
 if(flying(flight)||!site||inside||driving)return false;
 if(site.id===BOOKSHOP_ID&&gl&&program)return beginPremiumBookshop(site);
 const service=buildings.find(b=>b.id===site.service);if(!service)return false;
 if(target?.shop&&target.id===site.id){target=null;refreshRoute(true)}
 enterInterior({...service,name:site.name,color:site.color},'hall',{...site.door},site);if(inside?.room.mallScene){mallNavigation(true);updateHud();
  // Publish and draw the accepted atrium position with the new HUD. A slow
  // WebGL frame must not leave the visible mini-map on the previous street.
  minimap();
 }return true;
}
function wakeAtHospital(){
 recovery=null;roadCondition={...roadCondition,person:100};roadHit=null;
 inside={b:clinicBuilding,room:clinicRoom,returnPos:{...clinicExit},yaw:0,overview:false,streetWide:wideView,stair:null};
 Object.assign(player,clinicRoom.entry);yaw=.01;overview=false;wideView=false;driving=false;clear();saveCheckpoint();
 if(gl&&program)interiorBuffer=upload(interiorScene(clinicRoom,clinicBuilding),gl.STATIC_DRAW);
 $('overview').disabled=true;$('vehicle').disabled=true;$('leaveBuilding').hidden=false;
 updateCameraControls();updateHud();
}
function enterAdjacentRoom(){
 if(!inside||opened||inspection||screenActive||moduleHost.active||parentPaused)return false;
 const next=roomTransition(inside.b,inside.room,player);
 if(gl&&program&&!inside.retail){
  const portal=nearbyRoomPortal(inside.room,player)||innerDoorNear(inside.room,player,!!inside.museum);
  if(!portal)return false;inside.portalAssist={portal,until:elapsed+4.5};updateHud();return true;
 }
 if(!next)return false;
 if(gl&&interiorBuffer){for(const k of ['p','c','n','mat'])gl.deleteBuffer(interiorBuffer[k])}
 inside.room=next.room;interiorBuffer=null;activeQuest=null;Object.assign(player,next.spawn);
 yaw=.01;heading=0;lookElevation=null;clear();last=0;
 if(gl&&program)interiorBuffer=upload(interiorGeometry(inside.room,inside.b),gl.STATIC_DRAW);
 syncPlace(inside.b);syncRoom();updateJournal();updateHud();if(artWallFrames(inside.room).length)void refreshArtWall();return true;
}
function leaveInterior(walking=false){
 if(!inside)return;if(inside.room.retailShopId==='book-hall'&&(premiumVisit?.active||typeof inside.premiumOldEye==='boolean'||premiumHud))closePremiumView();if(inside.room.lunarScene)walking=false;closeInspection(false);closeWorldScreen();$('worldScreen').hidden=true;
 if(walking){const access=inside.access||inside.b,r=inside.b.id==='market'?marketEntryReturn(inside.b):entranceReturn(access),offset=gateVector(access,Math.max(-.55,Math.min(.55,player.x)),0);Object.assign(player,{x:r.x+offset.x,z:r.z+offset.z});if(access.gate){yaw+=gateYaw(access);heading+=gateYaw(access);const v=gateVector(access,walkX,walkZ);walkX=v.x;walkZ=v.z;}if(inside.b.id==='market'){marketEntryOpen=1;marketEntryRequested=true;}else{entranceStates.set(gateKey(access),1);entranceDirty=true;}}else{Object.assign(player,inside.returnPos);yaw=inside.yaw;}overview=inside.overview;wideView=inside.streetWide??false;
 if(gl&&interiorBuffer){gl.deleteBuffer(interiorBuffer.p);gl.deleteBuffer(interiorBuffer.c);gl.deleteBuffer(interiorBuffer.n);gl.deleteBuffer(interiorBuffer.mat)}
 if(gl&&museumDoorBuffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(museumDoorBuffer[k]);
 const recovered=inside.b.id==='recovery-clinic';
 inside=null;mallNav=[];mallOrigin=null;lookElevation=null;interiorBuffer=null;museumDoorBuffer=null;activeQuest=null;updateJournal();syncPlace(null);refreshRoute(true);saveCheckpoint();$('overview').disabled=false;$('vehicle').disabled=false;$('overview').setAttribute('aria-pressed',String(overview));updateCameraControls();$('leaveBuilding').hidden=true;if(!walking)clear();else{jump=groundJump();jumpBuffer=0;}updateHud();minimap();if(recovered)showDiscovery(chrome('recoveryExit'),gameLocale.lang);
}

const dir={arrowup:[0,-1],z:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],q:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const mul=scaleMaterial;
function mesh(){const p=[],c=[],mat=[];return {p,c,mat,tri(a,b,d,color){while(mat.length<p.length)mat.push(0);const material=color.material||[0,0,0];mat.push(...material,...material,...material);p.push(...a,...b,...d);c.push(...color,...color,...color)},quad(a,b,d,e,color){this.tri(a,b,d,color);this.tri(a,d,e,color)},
 box(x,y,z,w,h,d,color){const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],top=v=>[v[0],v[1]+h,v[2]];this.quad(a,b,top(b),top(a),mul(color,.63));this.quad(b,c,top(c),top(b),mul(color,.79));this.quad(c,e,top(e),top(c),mul(color,.94));this.quad(e,a,top(a),top(e),mul(color,.7));this.quad(top(a),top(b),top(c),top(e),color)},
 prism(x,y,z,r,h,color,n=12,topR=r){for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,P=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];this.quad(P(a,r,y),P(b,r,y),P(b,topR,y+h),P(a,topR,y+h),mul(color,.64+.34*(1+Math.cos(a))/2));this.tri([x,y+h,z],P(a,topR,y+h),P(b,topR,y+h),color)}}
 }}
// X Dimension: static, depth-tested brand relief; no extra collision or network state.
function dimensionRelief(m,x,y,z,width){
 const k=width/160,pt=([px,py])=>[x+(px-80)*k,y+(55-py)*k,z+.065];
 m.box(x,y-55*k,z,width,110*k,.10,[.063,.043,.098]);
 const face=(points,color,offset=0)=>{const a=points.map(p=>{const v=pt(p);v[2]+=offset;return v});m.quad(a[3],a[2],a[1],a[0],color)};
 face([[24,23],[67,23],[136,87],[93,87]],[.545,.361,.965]);
 face([[136,23],[93,23],[24,87],[67,87]],[.867,.839,.996],.004);
 face([[80,37],[98,55],[80,73],[62,55]],[.063,.043,.098],.008);
}
function appendRoomObject(m,o,i,c,light,room,b,labState,maquetteState,activityOpen=0){
   if((o.kind==='bookshop-atlas'||o.kind==='bookshop-memo'||o.kind==='bookshop-forma')&&appendBookshopObject(m,o,room,materialColor,signPixels))return;
   if(o.kind==='lab-eagle-maquette'&&appendEagleMaquette(m,o,maquetteState))return;
   if(room?.lunarScene&&lunarObject(m,o,room))return;
   if(o.kind==='lab-reliefoscope'&&appendLabReliefoscope(m,o,labState))return;
   if(addMuseumPremiumObject(m,o,room,b)||addMarketplaceHallObject(m,o,room))return;
   if(addLibraryObject(m,o)||archiveObject(m,o)||addMaterialGalleryObject(m,o))return;
   if(addActivityFurniture(m,o,room,b,activityOpen)){m.activityKind=activityFurnitureControl(o.kind)?o.kind:null;return;}
   const {x,z,w,h,d,kind}=o,base=mul(c,.7+i*.1),dark=[.13,.14,.19],glass=[.28,.75,.83],ivory=[.86,.82,.73];
   const box=(y,W,H,D,col,dx=0,dz=0)=>m.box(x+dx,y,z+dz,W,H,D,col);
   if(['archive','rack','vault'].includes(kind)){
    box(0,w,h,d,dark);for(let y=.32;y<h-.15;y+=.4){box(y,w*.88,.12,d*.92,base);box(y+.12,w*.13,.13,.06,light,-w*.31,d*.51)}
    if(kind==='vault'){box(.25,w*.8,h*.78,.12,base,0,d*.51);m.prism(x,h*.55,z+d*.6,.24,.14,ivory,8)}
   }else if(['screen','panel','display','easel'].includes(kind)){
    box(0,w*.7,.16,d*.9,dark);box(.16,.18,h-.16,.18,base,-w*.32);box(.16,.18,h-.16,.18,base,w*.32);
    box(h*.34,w,h*.66,.14,base);box(h*.39,w*.89,h*.55,.08,kind==='panel'||kind==='easel'?ivory:glass,0,.1);
    for(let k=0;k<4;k++)box(h*.47+k*h*.105,w*(.25+k*.09),.045,.04,kind==='easel'?base:dark,-w*.12,.16);
   }else if(['globe','sculpture','model','scanner','press'].includes(kind)){
    box(0,w,h,d,base);box(h,w*.88,.08,d*.88,ivory);
    appendCityAsset(m,cityAssetForKind(kind),x,h+.08,z,cityAssetScale(o));
   }else if(['bench','lounge'].includes(kind)){
    box(0,w,h*.38,d*.83,dark);box(h*.38,w,h*.62,d*.78,base);box(h,w,.54,.18,light,0,-d*.37);
   }else if(kind==='vitrine'){
    box(0,w,h,d,base);box(h,w*.94,.08,d*.94,ivory);appendCityAsset(m,cityAssetForKind(kind),x,h+.08,z,cityAssetScale(o));for(const dx of [-w*.44,w*.44])for(const dz of [-d*.42,d*.42])box(h,.045,1.15,.045,glass,dx,dz);
   }else{
    box(0,w*.88,h*.86,d*.85,base);box(h*.86,w,h*.14,d,ivory);
    if(['console','desk'].includes(kind)){box(h,w*.7,.54,.13,glass,0,-d*.25);box(h+.02,w*.45,.05,.3,dark)}
    if(kind==='stall'){box(h,.1,1.2,.1,dark,-w*.4);box(h,.1,1.2,.1,dark,w*.4);box(h+1.2,w,.14,d,light)}
    if(kind==='podium')box(h,w*.82,.16,d*.8,light);
   }
  }
function interiorGeometry(room,b){
 const m=mesh();if(room.lunarScene&&addLunarInterior(m,room))return m;
 const c=b.color,finish=roomFinish(b.group),museum=b.id==='museum';
 const wall=materialColor(museum?[.78,.73,.65]:finish.wall.map(v=>v*1.16+.045),museum?'limestone':'plaster');
 const floor=materialColor(museum?[.67,.62,.54]:finish.floor,museum?'limestone':finish.style==='civic'?'wood':'paving');
 const light=materialColor(finish.light,'light'),trim=materialColor(finish.trim,'metal');
 const shaped=formActive(room);
 if(room.mallScene)addMallArchitecture(m,room,signPixels,materialColor);
 else if(room.libraryScene)addLibraryArchitecture(m,room);
 else if(room.archiveScene)archiveArchitecture(m,room);
 else if(room.materialScene)addMaterialGalleryArchitecture(m,room);
 else if(shaped)addRoomForm(m,room,wall,floor,trim,light,materialColor);
 else {
 m.box(0,-.15,0,room.width,.15,room.depth,floor);
 // Cutaway presentation: low front/side walls and full rear gallery wall.
 m.box(0,0,-room.depth/2,room.width,room.height,.18,wall);
 if(!(room.continuous&&room.zone==='hall')){m.box(-room.width/2,0,0,.18,.55,room.depth,wall);m.box(room.width/2,0,0,.18,.55,room.depth,wall)}
 if(room.retail){const z=room.depth/2-.16;for(const side of [-1,1])m.box(side*1.22,0,z,.16,3.05,.20,trim);m.box(0,3.05,z,2.60,.14,.20,light);m.box(0,.03,room.exit.z,2.3,.018,.65,light)}
 addMuseumArchitecture(m,room);
 if(!room.architecture){
  const back=-room.depth/2;
  for(const side of [-1,1]){
   const x=side*room.width*.30;
   m.box(x,room.height-.55,back+.31,.53,.12,.33,trim);
   m.box(x,room.height-.58,back+.40,.38,.041,.19,light);
  }
  // Upper wall reveals create depth without closing the existing cutaway.
  for(let x=-room.width/2+.85;x<room.width/2-.70;x+=1.55)
   m.box(x,room.height-.87,back+.103,.019,.62,.026,mul(wall,.60));
 }
 // Avoid legacy raised grid lines crossing the new stone joints/parquet.
 if(!usesNewFloorFinish(room)){
  const tile=finish.style==='gallery'?2.8:finish.style==='civic'?1.2:2;
  for(let x=-room.width/2+tile;x<room.width/2;x+=tile)m.box(x,.004,0,.023,.012,room.depth,mul(trim,.53));
  for(let z=-room.depth/2+tile;z<room.depth/2;z+=tile)m.box(0,.004,z,room.width,.012,.023,mul(trim,.53));
 }
 m.box(0,.1,-room.depth/2+.13,room.width,.14,.12,trim);
 m.box(0,room.height-.26,-room.depth/2+.14,room.width,.08,.08,light);
 for(const side of [-1,1]){
  const x=side*(room.width/2-.24);
  m.box(x,.03,0,.10,.045,room.depth-.4,light);
  for(let z=-room.depth/2+2;z<room.depth/2-1;z+=3.8){if(room.continuous&&room.portals?.some(p=>p.side===side&&Math.abs(p.z-z)<1.35))continue;m.box(x,.55,z,.15,1.6,.24,trim);m.box(x,.58,z,.17,.08,.22,light)}
 }
 for(let x=-room.width/2+1.4;x<room.width/2-1;x+=2.8){
  m.box(x,.35,-room.depth/2+.17,.075,room.height-.7,.12,trim);
  if(finish.style==='lab'||finish.style==='workshop'){m.box(x+.32,room.height-.8,-room.depth/2+.18,.5,.13,.1,light)}
  else {m.box(x,room.height-.6,-room.depth/2+.22,.45,.12,.27,trim);m.box(x,room.height-.63,-room.depth/2+.23,.32,.05,.22,light)}
 }
 }
 addInteriorFloorFinish(m,room,b);
 for(const [i,o] of room.objects.entries())appendRoomObject(m,o,i,c,light,room,b);
 addInteriorInformationMount(m,b,room,materialColor);
 if(room.retail&&!room.mallScene){retailInterior(m,room,materialColor);if(room.retailShopId==='book-hall')addBookshopClue(m,room,materialColor,signPixels);}
 if(b.id==='venues'){
  const screen=room.objects.find(o=>o.kind==='screen');
  if(screen)for(let i=-1;i<=1;i++){
   const x=screen.x+i*screen.w*.24;
   m.box(x,screen.h*.54,screen.z+screen.d*.47,screen.w*.193,.38,.04,materialColor([.23,.20,.31],'metal'));
   m.box(x,screen.h*.59,screen.z+screen.d*.47+.024,screen.w*.14,.25,.012,materialColor([.12,.10,.19],'glass'));
  }
 }
 appendRoomTerminalAndPortals(m,room,light,b);
 if(!room.mallScene&&!room.libraryScene&&!room.archiveScene&&!room.materialScene&&!shaped&&room.architecture!=='museum-corridor')addRoomWallDesign(m,room,b,finish);
 if(room.zone==='hall'&&!room.retail){if(b.id==='market')addMarketEntry(m,{...b,door:{x:0,z:room.depth/2+.70}},0,true);else addEntranceFrame(m,b,{interior:true,room});}
 if(!room.mallScene&&!room.libraryScene&&!room.archiveScene&&!room.materialScene&&!shaped)dimensionRelief(m,0,room.height-.42,-room.depth/2+.24,1.05);
 return m;
}
function appendRoomTerminalAndPortals(m,room,light,b){
 const sz=room.terminal.z-1.6;
 if(addWallTerminal(m,room,light,materialColor([.38,.33,.29],'metal'),materialColor([.10,.14,.18],'glass'))||addMuseumPremiumTerminal(m,room,b)||addMarketplaceHallTerminal(m,room)){}else if(room.libraryScene||room.archiveScene||room.materialScene){const brass=materialColor([.75,.52,.25],'metal'),walnut=materialColor([.37,.22,.12],'wood');m.box(0,1.00,sz-.12,5.6,2.85,.22,walnut);m.box(0,1.05,sz+.002,5.4,2.75,.012,materialColor([.64,.52,.36],'limestone'));for(const x of [-2.82,2.82])m.box(x,1,sz,.09,2.85,.1,brass);for(const y of [1,3.8])m.box(0,y,sz,5.65,.07,.12,brass);}else{
 m.box(0,1.00,sz-.12,5.6,2.85,.22,[.16,.13,.24]);m.box(0,1.05,sz+.002,5.4,2.75,.012,[.12,.16,.25]);
 for(const x of [-2.82,2.82])m.box(x,1,sz,.08,2.85,.1,light);
 for(const y of [1,3.8])m.box(0,y,sz,5.65,.055,.12,light);}
 if(room.wallScreen){m.prism(room.terminal.x,.015,room.terminal.z,.34,.025,light,24,.34);}else if(!addMuseumPremiumFloorMarkers(m,room,b)&&!addMarketplaceHallFloorMarkers(m,room)){m.box(0,.02,room.terminal.z,2.4,.05,2.4,light);m.box(0,.02,room.entry.z,2.6,.05,1.4,[.85,.9,.98]);}
 for(const portal of room.portals||[]){
  if(portal.side){if(room.continuous)addInnerDoorFrame(m,room,portal,true);continue;}
  const color=portal.to==='upper'?[.77,.67,1]:[.30,.82,.87];
  m.box(portal.x,.06,portal.z,1.9,.05,1.45,color);
  addInnerDoorFrame(m,room,portal,!!room.continuous);
 }
}
// A saved draft appears only on this device. Keep it outside canonical service/ownership registries.
function syncLocalDraft(){
 let raw=null;try{raw=localStorage.getItem(DRAFT_KEY)}catch{}
 const next=draftBuilding(decodeLocalDraft(raw),freeParcels());localDraft=next;setLocalDraftObstacle(next);
 if(next){const avatar=inside?inside.returnPos:player;if(draftFootprintBlocked(next,avatar.x,avatar.z)){
  const safe=[next.door,{x:next.x-next.w/2-1.6,z:next.z},{x:next.x+next.w/2+1.6,z:next.z},{x:next.x,z:next.z-next.depth/2-1.6}].find(p=>!blocked(p.x,p.z));if(safe)Object.assign(avatar,safe);
 }
 if(draftFootprintBlocked(next,car.x,car.z,CAR_RADIUS)){electricFlight=electricGround();electricLaunch=null;flightTrial=flightTrialIdle();const safe=[{x:next.x,z:next.z+next.depth/2+4},{x:next.x,z:next.z-next.depth/2-4},{x:next.x-next.w/2-4,z:next.z},{x:5,z:0}].find(p=>!blockedVehicle(p.x,p.z,CAR_RADIUS));if(safe)Object.assign(car,safe,{speed:0});driving=false;}}
 if(gl&&program){if(draftBuffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(draftBuffer[k]);draftBuffer=null;if(next){const m=mesh();addDraftBuilding(m,next,materialColor,signPixels);draftBuffer=upload(m,gl.STATIC_DRAW)}}
 map.dataset.localDraft=next?.parcelId||'';canvas.dataset.localDraft=next?.parcelId||'';canvas.dataset.localDraftTriangles=String(draftBuffer?draftBuffer.count/3:0);saveCheckpoint();refreshRoute(true);
}
function freeParcelHere(){const p=parcelAt(player.x,player.z);return p&&!p.buildingId?p:null}
function naturalLandscape(m,bounds){
 const {minX,maxX,minZ,maxZ}=bounds;
 const waterY=-.16,segments=56,left=minX-82,step=(maxX-minX+164)/segments;
 const river=(x)=>({z:maxZ+75+8*Math.sin(x*.021)+3*Math.sin(x*.047),half:6+1.6*Math.sin(x*.032+1)});
 const water=[.12,.32,.40],bank=[.29,.35,.29],grass=[.20,.31,.25];
 const quad=(a,b,c,d,color)=>{m.tri(a,d,c,color);m.tri(a,c,b,color)};
 // The river and hills are scenery beyond the collision boundary, not traversable terrain.
 for(let i=0;i<segments;i++){
  const x=left+i*step,X=x+step,a=river(x),b=river(X);
  quad([x,waterY,a.z-a.half],[X,waterY,b.z-b.half],[X,waterY,b.z+b.half],[x,waterY,a.z+a.half],water);
  for(const sign of [-1,1]){
   const innerA=[x,waterY,a.z+sign*a.half],innerB=[X,waterY,b.z+sign*b.half];
   const outerA=[x,.12,a.z+sign*(a.half+3)],outerB=[X,.12,b.z+sign*(b.half+3)];
   if(sign===1)quad(innerA,innerB,outerB,outerA,bank);else quad(outerA,outerB,innerB,innerA,bank);
  }
  // Narrow, alternating highlights suggest flow, without claiming physical reflection.
  if(i%3===0){const z=a.z+.8*Math.sin(i),Z=b.z+.8*Math.sin(i);quad([x+1,waterY+.012,z],[X-1,waterY+.012,Z],[X-1,waterY+.012,Z+.18],[x+1,waterY+.012,z+.18],[.24,.45,.51]);}
 }
 // Two distant crossings, aligned with the actual river width at each site.
 for(const x of [-82,73]){
  const r=river(x),length=2*r.half+12;
  m.box(x,.13,r.z,5.6,.38,length,[.50,.49,.43]);
  for(const side of [-1,1]){
   m.box(x+side*2.7,.51,r.z,.18,.65,length,[.38,.40,.42]);
   for(const z of [r.z-length*.42,r.z+length*.42])m.box(x+side*2.5,-.35,z,.7,.92,.9,[.40,.42,.41]);
  }
 }
 // Continuous low-poly hills, smoothly blending to the existing ground at the edges.
 const ground=-.38;
 for(const side of [-1,1]){
  const edge=side===1?maxZ+99:minZ-65;
  const point=(i,j)=>{
   const x=left+i*step,z=edge+side*j*9;
   const blend=Math.sin(Math.PI*j/12)**2*Math.sin(Math.PI*i/segments)**2;
   const height=blend*(7+5*Math.sin(x*.026+j*.42)**2+5*Math.cos(x*.015-j*.26)**2);
   return [x,ground+height,z];
  };
  for(let i=0;i<segments;i++)for(let j=0;j<12;j++){
   const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
   const tint=.025*Math.sin(i*.62+j*.47),color=grass.map(v=>v+tint);
   if(side===1)quad(a,b,c,d,color);else quad(d,c,b,a,color);
  }
 }
}
function organicCommunityPlaza(m){
 const center=[0,.006,65],outline=[[-43,-7],[-32,-11],[-12,-10],[3,-12],[25,-9],[43,-5],[45,3],[32,11],[8,12],[-15,10],[-35,12],[-46,4]];
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];
  m.tri(center,[b[0],.006,65+b[1]],[a[0],.006,65+a[1]],[.33,.32,.36]);
 }
}
function scenery(){const m=mesh(),dark=[.13,.14,.21],pave=materialColor([.41,.41,.38],"paving"),white=[.92,.88,.99];
 for(const shop of shoppingSites){addShoppingBuilding(m,shop,materialColor,signPixels);addPlacePlaque(m,shop,materialColor,signPixels);}
 // Non-playable landscape extension avoids the abrupt void at map edges.
 const cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 m.box(cx,-.65,cz,720,.26,720,[.16,.19,.22]);
 addLuxuryLandscape(m,districts,bounds);
 addBotanicalCanopies(m);addEcoSkyline(m,bounds);
 naturalLandscape(m,bounds);
 addSilverMoon(m);addLunarCauseway(m);
 // Layered, irregular skyline: separate clusters, varied setbacks and tapered crowns.
 // All decorative structures remain outside the playable city boundary.
 for(const side of [-1,1])for(let i=0;i<32;i++){
  const seed=(i*73+19+(side+1)*31)%101;
  const x=bounds.minX-42+i*12+Math.sin(i*2.39+side)*3.2;
  const z=(side<0?bounds.minZ:bounds.maxZ)+side*(22+seed%19+12*Math.sin(i*.47)**2);
  if(side===1&&Math.abs(x-silverMoon.door.x)<37)continue;
  const w=4.8+seed%6,d=5.2+(seed*3)%7,h=(8+(seed*7)%29)*(side===1&&Math.abs(x-silverMoon.door.x)<70?.68:1);
  const color=[.17+(seed%5)*.021,.20+(seed%7)*.014,.24+(seed%4)*.027];
  if(i%4===0){
   m.prism(x,-.3,z,w*.49,h,color,12,.78);
   m.prism(x,h-.3,z,w*.39,3.8,[.30,.34,.40],12,.22);
  }else if(i%4===1){
   m.box(x,-.3,z,w,h*.64,d,color);
   m.box(x+w*.12,h*.64-.3,z,w*.68,h*.36,d*.76,mul(color,1.12));
  }else if(i%4===2){
   m.box(x,-.3,z,w,h,d,color);
   m.box(x,h-.3,z,w*.75,1.4,d*.78,[.30,.33,.40]);
   m.box(x-w*.27,h*.42,z,w*.35,h*.24,d*.85,mul(color,.86));
  }else{
   m.box(x,-.3,z,w*.42,h,d,color);
   m.box(x+w*.38,-.3,z,w*.38,h*.74,d*.85,mul(color,1.16));
  }
  for(let y=2;y<h*.62;y+=3.1)m.box(x,y,z-side*(d/2+.03),w*.54,.24,.05,[.32,.37,.45]);
 }
 // Uneven groves soften the edges instead of forming a straight tree wall.
 for(const side of [-1,1])for(let i=0;i<22;i++){
  const z=bounds.minZ-15+i*8.8+Math.sin(i*1.73)*2.8;
  const x=(side<0?bounds.minX:bounds.maxX)+side*(10+5*Math.sin(i*.87)**2);
  const h=2.8+(i*7%5)*.38,r=1.2+(i*3%5)*.19;
  m.box(x,-.3,z,.32,h,.32,[.24,.18,.13]);
  // Each distant grove has a tapered rounded three-tier crown and a
  // distinct offset bough; no new walkable obstacle or animated CPU mesh.
  const y=h*.48,cht=h*.92,phase=i*2.39+side,foliage=rgb=>materialColor(rgb,'foliage',{anchor:y,weight:.9});
  m.prism(x,y,z,r*.48,cht*.25,foliage([.16,.28,.19]),8,r*.87);
  m.prism(x,y+cht*.25,z,r*.87,cht*.35,foliage([.20+(i%3)*.035,.34+(i%4)*.025,.26]),8,r*.92);
  m.prism(x,y+cht*.60,z,r*.92,cht*.40,foliage([.28,.45,.28]),8,r*.16);
  const bx=x+Math.sin(phase)*r*.39,bz=z+Math.cos(phase)*r*.39,br=r*.5;
  m.prism(bx,y+cht*.20,bz,br*.52,cht*.24,foliage([.17,.32,.21]),7,br);
  m.prism(bx,y+cht*.44,bz,br,cht*.26,foliage([.29,.43,.27]),7,br*.17);
 }
 m.box(cx,-.3,cz,bounds.maxX-bounds.minX,.25,bounds.maxZ-bounds.minZ,dark);
 addUrbanDistrictGround(m,districts,roads,blocked,freeParcels(),materialColor);
 organicCommunityPlaza(m);
 addStreetGatherings(m,materialColor);
 for(const p of freeParcels()){
  const [x0,z0,x1,z1]=p.rect,x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
  m.box(x,.02,z,w,.035,d,[.18,.27,.25]);
  for(const edge of [x0+.2,x1-.2])m.box(edge,.06,z,.14,.035,d-.4,[.65,.91,.67]);
  for(const edge of [z0+.2,z1-.2])m.box(x,.06,edge,w-.4,.035,.14,[.65,.91,.67]);
  m.box(x,.06,z,2,.025,.2,[.65,.91,.67]);m.box(x,.06,z,.2,.025,2,[.65,.91,.67]);
  const lot=plotById(p.id),glyph=signPixels(p.id.replace('parcel-free-','LOT 0')),unit=.11,ink=materialColor([.92,.98,.79],'light'),pz=z0+1.25;
  if(lot){m.box(x,.073,pz,3.8,.025,.88,materialColor([.08,.22,.21],'stone'));for(const [col,row] of glyph.pixels){const px=x+(col-(glyph.width-1)/2)*unit,zz=pz+(row-2)*unit,r=unit*.4;m.quad([px-r,.105,zz-r],[px+r,.105,zz-r],[px+r,.105,zz+r],[px-r,.105,zz+r],ink);}}
 }
 // Render the authored polylines as narrow ribbons, not axis-aligned bounding boxes.
 function ribbon(a,b,width,y,color){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.001)return;
  const nx=-dz/l*width/2,nz=dx/l*width/2;
  const p=[a[0]+nx,y,a[1]+nz],q=[b[0]+nx,y,b[1]+nz],r=[b[0]-nx,y,b[1]-nz],t=[a[0]-nx,y,a[1]-nz];
  m.tri(p,q,r,color);m.tri(p,r,t,color);
 }
 addRealRoads(m,roads,materialColor);
 appendWaterMemoryAccess(m,materialColor);
 // In-world exhibitions stay low and leave a continuous approach around each plinth.
 for(const site of exhibitionSites){
  const tone=materialColor(site.color,'metal'),glint=materialColor(site.color,'light');
  m.prism(site.x,.02,site.z,1.45,.32,pave,20);
  if(site.dir==='N')for(let i=-1;i<=1;i++)m.prism(site.x+i*.66,.34,site.z,.31,3.8-Math.abs(i)*.83,tone,6,.12);
  if(site.dir==='S')for(let i=0;i<5;i++)m.prism(site.x+(i-2)*.40,.34,site.z,.26,.9+i*.42,tone,5,.075);
  if(site.dir==='E')for(let i=-1;i<=1;i++)m.box(site.x+i*.62,.34,site.z,.42,2.1+(i+1)*.52,.40,materialColor(site.color,'glass'));
  if(site.dir==='O'){m.prism(site.x,.34,site.z,.83,1.92,tone,7,.49);m.prism(site.x,2.26,site.z,.49,.78,tone,7,.06)}
  m.box(site.x,.38,site.z+1.12,1.42,.09,.13,glint);
 }
 addCivicLandmarks(m);
 addOutdoorArtWalk(m);
 addSecretPath(m);
 // Individual forecourts and paths to the actual service entrances.
 for(const b of buildings){
  m.box(b.x,.012,b.z,b.w+1.4,.035,b.depth+1.4,pave);
  ribbon([b.x,b.z+b.depth/2],[b.door.x,b.door.z+1.3],2.7,.095,pave);
 }
 for(const b of buildings){if(b.id==='venues')continue;const c=mul(b.color,.8);m.box(b.x,.12,b.door.z+1.5,b.w*.7,.025,.22,c);}
 for(const b of buildings){const {x,z,w,depth:d}=b,palette=luxuryProfile(b.group),base=materialColor(palette.stone,'stone'),light=materialColor(palette.trim,'metal');
  if(!addLibraryExterior(m,b)&&!addHatomArchitecture(m,b)){const first=m.p.length/3;appendSignatureBuilding(m,b);if(b.id==='museum')m.museumSpan={first,count:m.p.length/3-first};}
  if(b.id!=='venues')addPlacePlaque(m,b,materialColor,signPixels);
  if(b.id==='market')addMarketEntry(m,b,0,true);else addEntranceFrame(m,b);
  // Brass inlays sit flush with the forecourt; nothing new blocks the path.
  if(b.id==='museum')m.box(b.door.x,.084,b.door.z+.38,b.w*.69,.017,4.2,materialColor([.61,.60,.56],'limestone'));
  if(b.id==='venues'){addStadiumPlace(m,b);addStadiumGatePlaces(m,b);for(const g of stadiumGates(b).slice(1))addEntranceFrame(m,g);continue;}
  if(b.id==='dao'){
   addParliamentExterior(m,b);
   // An open ceremonial forecourt gives the palace a real viewing distance.
   const paving=materialColor([.71,.66,.55],'limestone'),gold=materialColor([.58,.44,.28],'metal');
   m.box(b.x,.018,b.z+d/2+4.25,w,.035,8.5,paving);
   for(const side of [-1,1])m.box(b.x+side*2.7,.062,b.z+d/2+4.25,.055,.012,8.3,gold);
   const glyph=monumentSignPixels('PARLEMENT DAO'),unit=Math.min(.11,7.8/glyph.width),zName=b.z+d*.48+.44;
   const nameColor=materialColor([.30,.20,.10],'metal');
   for(const [col,row] of glyph.pixels){
    const px=b.x+(col-(glyph.width-1)/2)*unit,py=8.67+(6-row)*unit,r=unit*.40;
    m.quad([px-r,py-r,zName],[px+r,py-r,zName],[px+r,py+r,zName],[px-r,py+r,zName],nameColor);
   }
  }
  const pathZ=b.z+d*.5+1.35,doorGlow=materialColor(palette.trim.map((v,i)=>.54*v+[.43,.41,.34][i]),'light');
  m.box(b.door.x,.095,pathZ,2.12,.025,2.74,base);
  for(const s of [-1,1])m.box(b.door.x+s*.99,.121,pathZ,.065,.016,2.82,light);
  m.box(b.door.x,.123,b.door.z,1.98,.016,.075,light);
  if(b.id!=='hatom'){
  m.box(b.door.x,2.82,b.z+d*.5+.09,2.36,.095,.075,doorGlow);
  for(const s of [-1,1]){m.box(x+s*w*.41,.28,z+d*.46,.14,3.1,.14,base);m.box(x+s*w*.41,3.34,z+d*.46,.45,.12,.46,light)}
  dimensionRelief(m,x,3.8,z+d*.50+.12,1.6);
  // Recessed entrance details stay within existing building footprints.
  for(const s of [-1,1]){m.box(x+s*.95,.35,z+d*.49,.10,2.7,.11,light);m.box(x+s*.34,1.35,z+d*.50,.055,.32,.045,white)}
  if(b.id!=='market')for(const side of [-1,1])m.box(x+side*1.12,.67,z+d*.5+.065,.072,1.94,.055,doorGlow);
  m.box(x,3.10,z+d*.46,2.8,.12,.26,base);m.box(x,3.04,z+d*.48,2.4,.045,.12,light);
  }
  const panel=wallPanel(b);m.box(panel.x,panel.y-.08,panel.z-.065,panel.w+.09,panel.h+.16,.17,light);m.box(panel.x,panel.y,panel.z,panel.w,panel.h,.11,b.id==='museum'||b.id==='dao'?[.38,.35,.30]:[.12,.10,.17]);
  addStreetInformationMounts(m,b,materialColor);
 }
 return m;
}
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function camera(eye,t){const z=norm(eye.map((x,i)=>x-t[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function perspective(aspect,fov=Math.PI/3){const f=1/Math.tan(fov/2),n=.1,far=850;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0])}
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o}
function exteriorEntranceMesh(){const m=mesh();for(const b of cityEntrances)if(b.id!=='market'){
 const opening=entranceStates.get(gateKey(b))||0,detail=opening>0||Math.hypot(player.x-b.door.x,player.z-b.door.z)<36;
 addEntranceLeaves(m,b,opening,{detail});
 }return m}
function drawExteriorEntrances(){if(!entranceBuffer)return;const cell=Math.floor(player.x/10)+','+Math.floor(player.z/10);
 if(entranceDirty||cell!==entranceLodCell){update(entranceBuffer,exteriorEntranceMesh(),gl.DYNAMIC_DRAW);entranceDirty=false;entranceLodCell=cell;}drawMesh(entranceBuffer)}
function upload(m,usage){const b={p:gl.createBuffer(),c:gl.createBuffer(),n:gl.createBuffer(),mat:gl.createBuffer(),count:0,capacity:0,arrays:null};return update(b,m,usage)}
function update(b,m,usage){const n=m.p.length;b.count=n/3;if(!n)return b;const grow=n>b.capacity;if(grow){b.capacity=usage===gl.STATIC_DRAW?n:2**Math.ceil(Math.log2(n));b.arrays={p:new Float32Array(b.capacity),c:new Float32Array(b.capacity),n:new Float32Array(b.capacity),mat:new Float32Array(b.capacity)}}b.arrays.p.set(m.p);b.arrays.c.set(m.c);b.arrays.mat.fill(0,0,n);b.arrays.mat.set(m.mat);faceNormals(m.p,b.arrays.n);for(const {start,normals} of m.normalOverrides??[])b.arrays.n.set(normals,start);for(const k of ['p','c','n','mat']){gl.bindBuffer(gl.ARRAY_BUFFER,b[k]);if(grow)gl.bufferData(gl.ARRAY_BUFFER,b.capacity*4,usage);gl.bufferSubData(gl.ARRAY_BUFFER,0,b.arrays[k].subarray(0,n))}return b}
function init(){gl=canvas.getContext('webgl',{antialias:true});if(!gl)throw Error('WebGL indisponible');program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Programme WebGL invalide');gl.useProgram(program);locations={attributes:Object.fromEntries(['p','c','n','mat'].map(k=>[k,gl.getAttribLocation(program,k)])),uniforms:Object.fromEntries(['daylight','sky','eyePos','mood','interior','sunDir','sunTint','detailLevel','limestoneMap','limestoneReady','streetAshlarMap','streetAshlarReady','hdrEnvironment','hdrEnvironmentReady','surfacePack','surfacePackReady','canalReflectionPass','canalReflectionReady','canalReflectionMap','canalReflectionViewport','solarShadowMap','solarShadowReady','solarShadowMatrix','starSkyMap','starSkyReady','starSkyBasis','waterMemoryNight','skyWeather','vegetationWind','shadowCasters[0]','shadowGroundY','interiorContactReady','architecturalLights[0]','reflectorBounds[0]','reflectorFacades[0]','trafficLights[0]','v','proj'].map(k=>[k,gl.getUniformLocation(program,k)]))};gl.enable(gl.DEPTH_TEST);museumStone=openLimestoneTexture(gl);streetAshlar=openStreetAshlarTexture(gl);hdrEnvironment=openHdrEnvironment(gl);surfacePack=openSurfacePack(gl);canalReflection=createCanalReflection(gl);starSky=openStarSkyTexture(gl);solarShadow=null;solarShadowAttempted=false;const sceneryMesh=scenery();world=upload(sceneryMesh,gl.STATIC_DRAW);world.museumSpan=sceneryMesh.museumSpan;world.cullPlan=buildStaticCullRanges(world.arrays?.p,world.arrays?.mat);entranceBuffer=upload(exteriorEntranceMesh(),gl.DYNAMIC_DRAW);entranceDirty=false;entranceLodCell=Math.floor(player.x/10)+','+Math.floor(player.z/10);actor=upload(mesh(),gl.DYNAMIC_DRAW);if(inside)interiorBuffer=upload(interiorScene(inside.room,inside.b),gl.STATIC_DRAW);try{marketScreens=createMarketScreens(gl)}catch{marketScreens=null}try{genesisRenderer=createGenesisRenderer(gl)}catch(error){genesisRenderer=null;console.warn('Genesis renderer unavailable:',error?.message)}initAntibes()}
function drawMesh(b,ranges=null){for(const [key,name] of [['p','p'],['c','c'],['n','n'],['mat','mat']]){gl.bindBuffer(gl.ARRAY_BUFFER,b[key]);const loc=locations.attributes[name];gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}if(ranges===null)gl.drawArrays(gl.TRIANGLES,0,b.count);else for(const r of ranges)gl.drawArrays(gl.TRIANGLES,r.first,r.count)}
// Explicit off switch is for rollback/identical-camera raster comparison only.
const staticCullEnabled=typeof location==='undefined'||new URLSearchParams(location.search).get('staticCull')!=='off';
const canalReflectionEnabled=typeof location==='undefined'||new URLSearchParams(location.search).get('canalReflection')!=='off';
function drawStaticWorld(v,p,pbrFrame){
 const visible=staticCullEnabled?staticVisibleRanges(world.cullPlan,v,p,world.count):null;
 const museum=buildings.find(b=>b.id==='museum'),near=!!museum&&Math.hypot(player.x-museum.x,player.z-museum.z)<46;
 const eligible=near&&!inside&&!overview&&!inspection&&!introCamera&&!film&&!onAntibes()&&qualityMode!=='performance'&&!!pbrFrame;
 const tier=qualityMode==='quality'&&renderScale>=.85&&canvas.clientWidth>=900?'quality':'mobile';
 const ranges=museumPbr.ranges({gl,ranges:visible,count:world.count,span:world.museumSpan,eligible,tier,frame:pbrFrame?{v,projection:p,offset:[museum.x,0,museum.z],...pbrFrame}:null,onDrawFailure:()=>gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)});
 drawMesh(world,ranges);
 canvas.dataset.staticWorldTriangles=String(world.count/3);
 canvas.dataset.staticSubmittedTriangles=String(ranges===null?world.count/3:ranges.reduce((n,r)=>n+r.count/3,0));
 canvas.dataset.staticDrawRanges=String(ranges===null?1:ranges.length);
}
function person(m,x,z,c,moving=false,phase=0,facing=0,detail=false,speed=moving?.65:0,skin,style='explorer',gesture='none',seconds=elapsed,lift=0,portraitAccent=false,bodyScale=null,form=null,speechMouth=0){
 const ground=inside?.stair?connectorHeight(inside.stair.plan,x):inside?0:.15+worldGround({x,z});
 if(detail&&inside&&!interiorContactEligible({inside,inspection,overview,introCamera,film}))contactShadow(m,x,z,ground,mul(luxuryFinish(inside.b.group,roomFinish(inside.b.group)).floor,.64));
 const isPlayer=x===player.x&&z===player.z&&style===selectedOutfit;
 const locomotion=isPlayer&&!inside?.stair&&!recovery&&!flying(flight)&&!isAirborne(jump)&&playerLocomotion?humanLocomotionPose(playerLocomotion):null;
 const flightPose=isPlayer&&!inside&&!recovery&&flying(flight)?eagleFlightPose(flight,seconds,reducedFX):null;
 const actorOptions={x,z,color:c,seconds,speed,phase,facing,detail,skin,ground:ground+lift,style,gesture,portraitAccent,bodyScale,form,locomotion,flightPose,speechMouth};
 // The same foot-plant solver drives both authored player mesh LODs.
 // Other residents, recovery, stairs and jump retain their existing paths.
 if(isPlayer&&(locomotion||flightPose||detail&&renderScale>=.85))appendSignatureAvatar(m,{...actorOptions,detail:detail&&renderScale>=.85});
 else characterMesh(m,actorOptions);
}
let mallPeopleRoom=null,mallPeopleTime=-1,mallPeoplePose=[];
function interiorResidents(){
 // Collide only with the verified rendered actor at its exact scene anchor.
 if(inside?.room?.retailShopId==='book-hall'&&activePremiumRoom()){const q=premiumVisit.active.residentPose();return q?[q]:[];}
 if(!inside||inside.stair){mallPeopleRoom=null;mallPeoplePose=[];return [];}
 if(inside.room.mallScene){
  // Cache the moving visitors once per actual simulation frame. Both the
  // room renderer and player contacts see the same yielding positions.
  if(mallPeopleRoom===inside&&mallPeopleTime===elapsed)return mallPeoplePose;
  const previous=mallPeopleRoom===inside?new Map(mallPeoplePose.map(p=>[p.id,p])):new Map();
  mallPeopleRoom=inside;mallPeopleTime=elapsed;
  mallPeoplePose=mallResidents(inside.room,elapsed,player).map(p=>{
   if(!p.walking)return p;
   const old=previous.get(p.id)||p,d=Math.hypot(p.x-old.x,p.z-old.z),k=d>.12?.12/d:1;
   const q=avoidCitizenBodies(old,{x:old.x+(p.x-old.x)*k,z:old.z+(p.z-old.z)*k},[player],(x,z)=>insideBlocked(inside.room,x,z));
   return {...p,x:q.x,z:q.z,walking:Math.hypot(q.x-old.x,q.z-old.z)>.002};
  });
  return mallPeoplePose;
 }
 if(inside.room.lunarScene)return [];
 const intelligence=intelligenceResident(inside.room,player,elapsed,reducedFX);
 if(intelligence)return [intelligence];
 const resident=indoorServiceResident(inside.room,player,elapsed,reducedFX);
 const people=resident?[resident]:inside.b.id==='museum'||inside.room.retail||inside.room.archiveScene||inside.room.materialScene?[{x:-3.35,z:.85}]:[];
 if(inside.b.id==='museum'){const archivist=museumArchivist(inside.room,player,elapsed,reducedFX);if(archivist)people.push(archivist)}
 return people;
}
let streetRouteGuide;
function actorMesh(hideLocalAvatar=false){if(inside||inspection||introCamera||film){wheelSurfaceFX?.suspend();delete canvas.dataset.wheelTrackCount;delete canvas.dataset.wheelParticleCount;delete canvas.dataset.wheelFxTriangles;delete canvas.dataset.wheelSpawnTracks;delete canvas.dataset.wheelSpawnParticles;delete canvas.dataset.playerWheelSpawnTracks;delete canvas.dataset.playerWheelSpawnParticles;}genesisQueue=[];delete canvas.dataset.genesisFish;delete canvas.dataset.genesisFishTriangles;delete canvas.dataset.genesisBird;delete canvas.dataset.genesisBirdTriangles;delete canvas.dataset.genesisCube;delete canvas.dataset.genesisCubeTriangles;delete canvas.dataset.intelligenceGuide;delete canvas.dataset.intelligenceTriangles;if(inside){canvas.dataset.populationRendered='0';canvas.dataset.populationLocal='0'}const m=mesh();if(!inside&&marketEntry)addMarketEntry(m,marketEntry,marketEntryOpen);if(inside?.stair){if(!hideLocalAvatar)person(m,player.x,player.z,[.82,.64,.98],Math.hypot(walkX,walkZ)>.3,0,avatarFacing(heading),qualityMode!=='performance',Math.min(1,Math.hypot(walkX,walkZ)/3.2),undefined,selectedOutfit,'none',elapsed,jump.height);return m}if(inside){if(!inspection&&inside.room.zone==='hall'&&!inside.retail&&!inside.room.lunarScene&&!interiorDoorCutaway){if(inside.b.id==='market')addMarketEntry(m,{...inside.b,door:{x:0,z:inside.room.depth/2+.70}},interiorDoorOpening);else addEntranceLeaves(m,inside.b,interiorDoorOpening,{interior:true,room:inside.room});}if(!inspection&&!hideLocalAvatar)person(m,player.x,player.z,[.82,.64,.98],!conversationScene&&Math.hypot(walkX,walkZ)>.3,0,conversationScene?.shot.playerFacing??avatarFacing(heading),qualityMode!=='performance',conversationScene?0:Math.min(1,Math.hypot(walkX,walkZ)/8),undefined,selectedOutfit,'none',elapsed,jump.height);const roomPeople=interiorResidents();if(inside.room.mallScene){for(const q of roomPeople)person(m,q.x,q.z,q.color,q.walking,q.phase,q.facing,qualityMode!=='performance'&&renderScale>=.75,q.walking?.65:0,undefined,'curator','none',elapsed);}else {const guide=roomPeople[0];if(guide?.id==='guide-xorus'||guide?.id==='guide-lia'){if(!inspection){const tris=appendIntelligenceAvatar(m,conversationScene?.id===guide.id?{...guide,facing:conversationScene.shot.residentFacing}:guide,conversationScene?.id===guide.id||qualityMode!=='performance'&&renderScale>=.75);canvas.dataset.intelligenceGuide=guide.name;canvas.dataset.intelligenceTriangles=String(tris);}}else if(guide)person(m,guide.x,guide.z,guide.color??[.55,.86,.92],!!guide.walking,guide.phase??1.2,guide.facing??.35,qualityMode!=='performance'&&renderScale>=.75&&Math.hypot(guide.x-player.x,guide.z-player.z)<12,guide.speed??0,[.48,.29,.20],'curator',guide.gesture??'none',guide.seconds??elapsed);}
 if(inside.b.id==='museum'&&!inspection){
  const archivist=roomPeople[1];
  if(archivist)person(m,archivist.x,archivist.z,[.23,.28,.32],false,29.1,conversationScene?.id==='museum-archivist'?conversationScene.shot.residentFacing:archivist.facing,conversationScene?.id==='museum-archivist'||qualityMode!=='performance'&&renderScale>=.75,0,[.72,.52,.39],'mystery','listen',archivist.seconds,0,false,null,null,conversationMouth('museum-archivist'));
 }
 if(inside.b.id==='venues'){
  const screen=inside.room.objects.find(o=>o.kind==='screen');
  if(screen)for(let i=-1;i<=1;i++){
   const gain=reducedFX?.72:.69+.26*Math.sin(elapsed*2.1+i*2.0);
   const accent=[[.91,.63,.36],[.43,.67,.91],[.48,.89,.73]][i+1];
   m.box(screen.x+i*screen.w*.24,screen.h*.71,screen.z+screen.d*.47+.035,screen.w*.13,.045,.02,materialColor(mul(accent,gain),'light'));
  }
 }
 const pulse=.78+.22*Math.sin(elapsed*2.2),light=mul(inside.b.color,pulse);
 for(const s of stationPoints(inside.room)){const done=progress.inspected.includes(s.id);m.prism(s.x,.035,s.z,.46,.045,done?[.35,.8,.55]:[.86,.68,1],16,.46);if(!done)m.prism(s.x,.85+Math.sin(elapsed*2)*.08,s.z,.10,.26,light,4,.02)}
 // Small holographic treasure effects; no solid geometry or financial state.
 const loot=inside.room.mallScene||inside.room.lunarScene?null:treasureSpot(inside.room);if(loot){const phase=reducedFX?0:elapsed*1.6,z=loot.z+1.15,x=loot.x,found=loot.kind==='key'?treasure.keys.includes(inside.b.id):treasure.claims.includes(inside.b.id),gold=found?[.35,.8,.55]:[.97,.71,.24];
  if(loot.kind==='chest'){m.box(x,.65,z,1.05,.44,.65,[.25,.17,.10]);m.box(x,1.09,z,1.1,.12,.7,gold);m.box(x,.86,z+.34,.23,.22,.05,gold)}else{m.prism(x,1.08,z,.25,.12,gold,12);m.box(x,.70,z,.13,.40,.12,gold);m.box(x+.13,.72,z,.25,.10,.12,gold)}
  m.prism(loot.x,.035,loot.z,.65,.045,gold,16,.65);
  const count=qualityMode==='performance'||reducedFX?3:8;for(let i=0;i<count;i++){const t=phase+i*2*Math.PI/count;m.prism(x+Math.cos(t)*.65,1.35+.14*Math.sin(t*2),z+Math.sin(t)*.46,.045,.12,gold,4,.02)}
 }
 // Clearly decorative signals, never market prices or transaction state.
 const tz=inside.room.terminal.z;
 if(!inside.room.wallScreen){m.prism(0,.1,tz,.82,.055,light,24,.82);m.prism(0,1.85+Math.sin(elapsed*2)*.12,tz,.20,.42,light,6,.02);}
 for(const o of inside.room.objects){
  if(['screen','console','desk','scanner','rack'].includes(o.kind)){
   const y=o.kind==='screen'?o.h*.6:o.kind==='rack'?o.h*.55:o.h+.14;
   m.box(o.x,y,o.z+o.d*.51,o.w*.33,.045,.045,light);
  }
  if(['globe','model','sculpture'].includes(o.kind)){
   const a=elapsed*.65;
   m.prism(o.x+Math.cos(a)*.37,o.h+.45,o.z+Math.sin(a)*.37,.07,.15,light,6,.04);
  }
 }
 return m}
 if(Math.hypot(player.x-physicsPractice.x,player.z-physicsPractice.z)<50)appendPracticePhysics(m,practiceBall,materialColor,qualityMode!=='performance'&&renderScale>=.75,practiceChallenge);
 const residents=streetCitizens(elapsed),activeGenesis=genesisActiveSet(residents,player),highDetail=!overview&&qualityMode!=='performance'&&renderScale>=.75,nearGenesis=genesisNearSet(residents,player,highDetail),localDetails=neighborhoodDetailSet(residents,player,highDetail),localBudget=neighborhoodRenderBudget(qualityMode,renderScale);
 let renderedLocal=0;
 for(const p of residents){
  const distance=Math.hypot(p.x-player.x,p.z-player.z),speaking=conversationScene?.id===p.id,detail=speaking||(p.localResident?localDetails.has(p.id):distance<12&&highDetail);
  if(p.localResident){
   if(distance>localBudget.visible||overview&&distance>32)continue;
   renderedLocal++;
   if(isXA0268(p)){const tris=appendXA0268(m,speaking?{...p,facing:conversationScene.shot.residentFacing,moving:false}:p,elapsed,{detail:speaking||distance<10&&highDetail,reduced:reducedFX,mouthOpen:conversationMouth(p.id)});canvas.dataset.genesisCube='XA-0268';canvas.dataset.genesisCubeTriangles=String(tris);continue;}
   if(isXA0264(p)){const tris=appendXA0264(m,speaking?{...p,facing:conversationScene.shot.residentFacing,moving:false}:p,elapsed,{detail:speaking||distance<10&&highDetail,reduced:reducedFX,mouthOpen:conversationMouth(p.id)});canvas.dataset.genesisBird='XA-0264';canvas.dataset.genesisBirdTriangles=String(tris);continue;}
   if(isXA0267(p)){const tris=appendXA0267(m,speaking?{...p,facing:conversationScene.shot.residentFacing,moving:false}:p,elapsed,{detail:speaking||distance<10&&highDetail,reduced:reducedFX,mouthOpen:conversationMouth(p.id)});canvas.dataset.genesisFish='XA-0267';canvas.dataset.genesisFishTriangles=String(tris);continue;}
   if(distance>localBudget.full){appendNeighborhoodSilhouette(m,p,elapsed);continue}
  }
  if(distance>=65&&!overview)continue;
  const genesis=genesisCharacter(p.id);
  if(genesis&&genesisRenderer&&!overview&&activeGenesis.has(p.id)){
   genesisRenderer.prepare(genesis.index);
   if(genesisRenderer.ready(genesis.index)){
    genesisQueue.push({index:genesis.index,x:p.x,z:p.z,ground:.15,facing:speaking?conversationScene.shot.residentFacing:p.facing,seconds:elapsed,phase:p.phase,moving:speaking?false:p.moving,speed:speaking?0:p.speed,lod:genesisLod(distance,detail&&(speaking||nearGenesis.has(p.id)))});
    continue;
   }
  }
  // Individual sculpture fallback keeps its original outfit/pose; only the
  // unsculpted roster uses the fictional, artwork-indexed geometry variants.
  const art=!genesis&&p.style!=='mystery'?genesisRoster(p.id):null,form=residentForm(art?.index);
  person(m,p.x,p.z,form?portraitPalettes[art.index-1]||p.color:p.color,speaking?false:p.moving,p.phase,speaking?conversationScene.shot.residentFacing:p.facing,detail,speaking?0:p.speed,p.skin,p.style,p.gesture,elapsed,0,!!p.localResident||!!form,p.bodyScale||null,form,conversationMouth(p.id));
 }
 canvas.dataset.populationRendered=String(renderedLocal);
 if(!overview)addBirdFlock(m,player,elapsed,daylightTime(elapsed).hour,{reduced:reducedFX,performance:qualityMode==='performance'||renderScale<.75});
if(!driving&&!hideLocalAvatar){
  const start=m.p.length;
  person(m,player.x,player.z,[.82,.64,.98],!conversationScene&&Math.hypot(walkX,walkZ)>.3,0,conversationScene?.shot.playerFacing??avatarFacing(heading),qualityMode!=='performance',conversationScene?0:Math.min(1,Math.hypot(walkX,walkZ)/8),undefined,selectedOutfit,'none',elapsed,jump.height+flight.height);
  if(eagleEquipped&&!recovery)eagleWingMesh(m,{x:player.x,z:player.z,ground:.15+worldGround(player)+flight.height+jump.height,facing:avatarFacing(heading),seconds:elapsed,state:flight,reduced:reducedFX});
  if(recovery){
   const tilt=reducedFX?1.42:Math.min(1.42,Math.max(0,elapsed-recovery.at)*4.3);
   const sin=Math.sin(tilt),cos=Math.cos(tilt);
   for(let j=start;j<m.p.length;j+=3){const x=m.p[j]-player.x,y=m.p[j+1];m.p[j]=player.x+x*cos-y*sin;m.p[j+1]=Math.max(.04,x*sin+y*cos);}
   for(const patch of m.normalOverrides||[])if(patch.start>=start)for(let j=0;j<patch.normals.length;j+=3){const x=patch.normals[j],y=patch.normals[j+1];patch.normals[j]=x*cos-y*sin;patch.normals[j+1]=x*sin+y*cos;}
  }
 }

 for(const b of buildings)if(wallArt[b.id]&&(overview||Math.hypot(b.x-player.x,b.z-player.z)<65))paintMesh(m,b,wallArt[b.id]);
 if(!inside&&!inspection&&!introCamera&&!film){
  const wheelOptions={focus:player,reduced:reducedFX,performance:qualityMode==='performance'||renderScale<.75,overview,detail:qualityMode==='quality'&&renderScale>=.9};
  wheelSurfaceFX??=createWheelSurfaceFX(roads);
  const emission=wheelSurfaceFX.observe(elapsed,[
   {id:'player',x:car.x,z:car.z,heading:car.heading,grounded:driving&&!electricInFlight(electricFlight),braking:driving&&car.braking},
   ...streetTraffic.current.map(v=>({id:v.id,x:v.x,z:v.z,heading:v.heading,grounded:true,braking:streetTraffic.braking(v.id)}))
  ],wheelOptions);
  const effects=wheelSurfaceFX.append(m,elapsed,materialColor,wheelOptions);
  canvas.dataset.wheelTrackCount=String(effects.tracks);canvas.dataset.wheelParticleCount=String(effects.particles);canvas.dataset.wheelFxTriangles=String(effects.triangles);
  canvas.dataset.wheelSpawnTracks=String(emission.spawnTracks);canvas.dataset.wheelSpawnParticles=String(emission.spawnParticles);canvas.dataset.playerWheelSpawnTracks=String(emission.playerSpawnTracks);canvas.dataset.playerWheelSpawnParticles=String(emission.playerSpawnParticles);
 }
 const vehicleDetail=qualityMode!=='performance'&&renderScale>=.78&&!overview;
 const heroVehicles=heroVehicleTargets(car,streetTraffic.current,player,qualityMode==='quality'&&renderScale>=.9&&!overview);
 canvas.dataset.heroVehicles=String(heroVehicles.size);canvas.dataset.playerVehicleStyle=heroVehicles.has(car)?'roadster-original':'standard';
 if(!inside&&driving&&!overview&&!film&&!introCamera)appendFlightTrialMarker(m,flightTrial,materialColor);
 const electricMeshStart=m.p.length;
 (heroVehicles.has(car)?vehicleHeroMesh:vehicleMesh)(m,car,mul([.72,.74,.78],.54+roadCondition.car*.0046),{detail:vehicleDetail,braking:driving&&car.braking,signal:driving?car.signal:0,blink:Math.floor(elapsed*2.5)%2===0});
 if(electricFlight.height>0){elevateElectricMesh(m,electricMeshStart,electricFlight.height);const c=materialColor([.25,.84,1],'light');m.box(car.x,electricFlight.height+.045,car.z,.74,.035,.85,c);}
 if(roadHit){const age=elapsed-roadHit.at;
  if(age<.4){const radius=.32+age*.9*(roadHit.severity??1);m.prism(roadHit.x,.045,roadHit.z,radius,.022,[.89,.50,.23],12,radius)}
  if(!reducedFX)for(const p of impactParticles(age,qualityMode==='performance'?4:9,roadHit.severity??1))m.prism(roadHit.x+p.x,p.y,roadHit.z+p.z,p.size,.08,[.96,.68,.34],4,.025);
 }
 for(const t of streetTraffic.current){const distance=Math.hypot(t.x-player.x,t.z-player.z);if(overview||distance<65)(heroVehicles.has(t)?vehicleHeroMesh:vehicleMesh)(m,t,t.color,{detail:vehicleDetail&&distance<22,utility:t.id%3===1,braking:streetTraffic.braking(t.id),signal:streetTraffic.signal(t.id),blink:Math.floor(elapsed*2.5)%2===0});}
 const gpsGround=cityGPS?.current(gpsRouteState()),activeGroundRoute=gpsGround?.manual?gpsGround.route:route;
 if((gpsGround?.manual||target)&&activeGroundRoute.length>1&&!overview&&!flying(flight)&&!electricInFlight(electricFlight))(streetRouteGuide??=createStreetRouteGuide())(m,activeGroundRoute,player,{driving,solid:blocked,ground:worldGround,color:materialColor([.72,.92,.44],'light')});
 const beaconTarget=gpsGround?.manual?(gpsGround.route.length>1?gpsGround.target:null):target;
 if(beaconTarget&&!(beaconTarget.id===waterMemorySite.id&&waterMemoryNear(player))&&!(beaconTarget.id===secretPathSite.id&&(secretPathNear(player)||secretPathCartelNear(player))))destinationBeacon(m,beaconTarget.door,worldGround,elapsed,reducedFX,overview||qualityMode==='performance'||renderScale<.75||Math.hypot(beaconTarget.door.x-player.x,beaconTarget.door.z-player.z)>60,materialColor([.86,1,.48],'light')); addFountainEffects(m,luxuryLandmarks,player,elapsed,reducedFX,qualityMode==='performance'||renderScale<.75);
return m}
function resizeScene(){const sizes=resizeSceneLayers(canvas,overlay,lc,window.devicePixelRatio,renderScale,qualityMode),status=resolutionStatus(sizes,inspection||screenActive||film||introCamera?null:qualityFps);const label=$('qualityStatus');if(label.textContent!==status)label.textContent=status}
const roomLightBuffer=new Float32Array(16);
function bindRoomLight(frame,ceiling=true){
 const lights=inside&&!inside.stair&&!inspection?packArchitecturalLights(inside.room,player,frame?p=>toMuseum(frame,p):undefined,roomLightBuffer,{ceiling,night:1-daylightTime(elapsed).day}):emptyArchitecturalLights;
 gl.uniform4fv(locations.uniforms['architecturalLights[0]'],lights);
}
function drawInteriorCeiling(eye){
 const room=inside?.room;
 if(ceilingRoom!==room){
  if(ceilingBuffer&&gl)for(const k of ['p','c','n','mat'])gl.deleteBuffer(ceilingBuffer[k]);
  ceilingBuffer=null;ceilingRoom=room;
 }
 const shown=ceilingVisible(room,eye,{wide:wideView||overview,stair:!!inside?.stair,inspection:!!inspection||screenActive});
 canvas.dataset.ceilingVisible=String(shown);
 const archiveFront=archiveFrontVisible(room,eye,{wide:wideView||overview,stair:!!inside?.stair,inspection:!!inspection||screenActive});
 if(!shown&&!archiveFront)return;
 if(!ceilingBuffer){const ceiling=mesh(),finish=roomFinish(inside.b.group);
  if(archiveFront)archiveFrontClosure(ceiling,room);
  else if(room.mallScene)addMallVault(ceiling,room,materialColor);
  else if(room.libraryScene)addLibraryVault(ceiling,room);
  else if(room.lunarScene)addLunarVault(ceiling,room);
  else{addInteriorCeiling(ceiling,room,inside.b);
   addRoomEnclosure(ceiling,room,materialColor(finish.wall.map(v=>v*1.16+.045),'plaster'),materialColor(finish.trim,'metal'),materialColor);}
  ceilingBuffer=upload(ceiling,gl.STATIC_DRAW)}
 drawMesh(ceilingBuffer);
}
function drawWaterMemory(){
 if(!waterMemoryInView(player)||inside||!gl)return;
 if(!waterMemoryPack&&!waterMemoryLoading&&!waterMemoryFailed){waterMemoryLoading=true;import('./city-water-memory-pack.mjs').then(pack=>{waterMemoryPack=pack;waterMemoryLoading=false;}).catch(()=>{waterMemoryLoading=false;waterMemoryFailed=true});}
 if(waterMemoryPack&&!waterMemoryBuffer){try{const m=mesh();appendWaterMemoryModel(m,waterMemoryPack.waterMeshGroups,materialColor);waterMemoryBuffer=upload(m,gl.STATIC_DRAW);canvas.dataset.waterMemoryModel='original';if(waterMemoryFallbackBuffer){for(const k of ['p','c','n','mat'])gl.deleteBuffer(waterMemoryFallbackBuffer[k]);waterMemoryFallbackBuffer=null}}catch{waterMemoryFailed=true;waterMemoryPack=null}}
 if(waterMemoryBuffer){drawMesh(waterMemoryBuffer);return}
 if(!waterMemoryFallbackBuffer){const m=mesh();appendWaterMemoryFallback(m,materialColor);waterMemoryFallbackBuffer=upload(m,gl.STATIC_DRAW)}
 canvas.dataset.waterMemoryModel=waterMemoryFailed?'fallback':'loading';drawMesh(waterMemoryFallbackBuffer);
}
function archivePilotFrame(v,p,w,h,eye,hideLocalAvatar=false){
 if(introCamera){archivesPbr.frame(null);return false;}
 const room=inside?.room;
 if(!room?.archiveScene){archivesPbr.leave();return false;}
 const nearDoor=room?.portals?.some(portal=>{const f=innerDoorFrame(room,portal,!!inside.museum);return Math.hypot(player.x-f.x,player.z-f.z)<2.5||Math.hypot(eye[0]-f.x,eye[2]-f.z)<1.6});
 const eligibility={archive:!!room?.archiveScene,stair:!!inside?.stair,inspection:!!inspection,screen:screenActive,wide:wideView||overview,cutaway:interiorDoorCutaway,nearDoor:!!nearDoor,low:qualityMode==='performance',cameraInside:!!room&&Math.abs(eye[0])<room.width/2-.17&&Math.abs(eye[2])<room.depth/2-.17&&eye[1]>0&&eye[1]<room.height-.17};
 const eligible=archivePbrEligible(eligibility);
 if(canvas.dataset.archivesPbr)canvas.dataset.archivesPbrEligibility=JSON.stringify({...eligibility,player:[player.x,player.z],eye});
 if(!eligible){archivesPbr.frame(null);return false;}
 return archivesPbr.frame({view:v,projection:p,width:w,height:h,makeMeshes(){
  const localActor=actorMesh(hideLocalAvatar),portals=mesh(),floor=mesh();
  // Genesis currently queues street-only meshes. Never conceal a queued cast.
  if(genesisQueue.length)throw Error('Genesis bridge not supported');
  const light=materialColor(roomFinish(inside.b.group).light,'light');
  // The original asset omits tessera/foundation; preserve the exact legacy
  // collision-aligned support envelope so no floor/side-wall void appears.
  archiveFloor(floor,room);archiveWalls(portals,room);archiveFrontClosure(portals,room);appendRoomTerminalAndPortals(portals,room,light,inside.b);
  for(const portal of room.portals||[])addInnerDoorLeaves(portals,room,portal,museumDoorStatus(room,portal)?.opening??0,!!inside.museum);
  return {actor:archiveMeshFrame(localActor,faceNormals),portals:archiveMeshFrame(portals,faceNormals),floor:archiveMeshFrame(floor,faceNormals)};
 }});
}
const streetWindUniform=new Float32Array(4);
let skyMode='auto';const skyWeatherUniform=new Float32Array(4);
function render(){if(inside?.room?.retailShopId==='book-hall'&&activePremiumRoom()&&!introCamera&&!film&&renderPremiumBookshop())return;if(!gl||!program){$('worldScreen').hidden=true;return;}resizeScene();const w=canvas.width,h=canvas.height;gl.viewport(0,0,w,h);const lighting=daylightTime(elapsed),waterNight=!inside&&!overview?waterMemoryHorizon(player):0,d=inside?1:lighting.day*(1-waterNight)+.24*waterNight,sky=inside?(inside.room.architecture?[.30,.255,.235]:[.08,.06,.12]):[.06+.39*d,.075+.44*d,.14+.43*d].map((c,i)=>c*(1-waterNight)+[.075,.115,.20][i]*waterNight);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(locations.uniforms.daylight,d);gl.uniform3fv(locations.uniforms.sky,sky);const sun=solarLighting(lighting.hour,!!inside);gl.uniform3fv(locations.uniforms.sunDir,inspection?.labState?labObjectReading(inspection.labState).direction:sun.direction);gl.uniform3fv(locations.uniforms.sunTint,sun.tint.map((c,i)=>c*(1-waterNight)+[.70,.83,1][i]*waterNight));gl.uniform1f(locations.uniforms.waterMemoryNight,waterNight);const atmosphere=skyWeather(elapsed,{mode:skyMode,inside:!!inside||!!inspection,cinematic:!!introCamera,reduced:reducedFX,performance:qualityMode==='performance'||renderScale<.75,lunar:waterNight});skyWeatherUniform.set([atmosphere.cloud,atmosphere.haze,atmosphere.driftX,atmosphere.driftZ]);gl.uniform4fv(locations.uniforms.skyWeather,skyWeatherUniform);canvas.dataset.skyWeather=atmosphere.label;streetWind(elapsed,!!inside||reducedFX,streetWindUniform);gl.uniform4fv(locations.uniforms.vegetationWind,streetWindUniform);const detail=qualityMode!=='performance'&&renderScale>=.75&&!overview;gl.uniform1f(locations.uniforms.detailLevel,detail?1:0);museumStone?.bind(locations.uniforms.limestoneMap,locations.uniforms.limestoneReady);streetAshlar?.bind(locations.uniforms.streetAshlarMap,locations.uniforms.streetAshlarReady);surfacePack?.bind(locations.uniforms.surfacePack,locations.uniforms.surfacePackReady,detail);canvas.dataset.surfacePack=surfacePack&&detail?'normal-roughness-ao':'analytic';const hdrSkyReady=hdrEnvironment?.bind(locations.uniforms.hdrEnvironment,locations.uniforms.hdrEnvironmentReady,{daylight:d,sunDir:sun.direction,sunTint:sun.tint,sky,cloud:atmosphere.cloud,haze:atmosphere.haze,driftX:atmosphere.driftX,driftZ:atmosphere.driftZ},detail&&!inside&&!inspection&&waterNight<.88,'street')||false;canvas.dataset.hdrEnvironment=hdrSkyReady?'rgbm-procedural':'analytic';const realStars=starSky?.bind(locations.uniforms.starSkyMap,locations.uniforms.starSkyReady,locations.uniforms.starSkyBasis,lighting.hour,!inside&&!inspection&&d<.42)||false;if(!starSky){gl.uniform1i(locations.uniforms.starSkyMap,STAR_SKY.unit);gl.uniform1f(locations.uniforms.starSkyReady,0);}canvas.dataset.starSky=realStars?'hyg-v41-mag6':inside?'indoor':d>=.42?'daylight':'unavailable';canvas.dataset.starSkyCount=String(realStars?STAR_SKY.count:0);canvas.dataset.skyCloud=atmosphere.cloud.toFixed(3);canvas.dataset.skyHaze=atmosphere.haze.toFixed(3);canvas.dataset.skyDaylight=d.toFixed(3);const shadowEnabled=!inspection&&!overview&&!inside?.stair&&!inside?.museum&&!introCamera&&!film;
 gl.uniform1f(locations.uniforms.shadowGroundY,inside?0:.15+worldGround(player));
 const indoorContacts=interiorContactEligible({inside,inspection,overview,introCamera,film});
 gl.uniform1f(locations.uniforms.interiorContactReady,indoorContacts?1:0);
 const localShadows=shadowEnabled?(inside?(indoorContacts?new Float32Array(32):detail?shadowCasters(buildings,inside.room,player,streetWindUniform):new Float32Array(32)):exteriorShadowCasters({focus:player,player,actors:streetCitizens(elapsed),vehicles:electricInFlight(electricFlight)?streetTraffic.current:[car,...streetTraffic.current],buildings,landmarks:lunarTowers,sun:sun.direction,lift:jump.height+flight.height,driving,low:!detail})):new Float32Array(32);
 gl.uniform4fv(locations.uniforms['shadowCasters[0]'],localShadows);
 canvas.dataset.groundShadow=indoorContacts?'interior-contact-soft':shadowEnabled&&!inside?'analytic-soft':'legacy-interior';canvas.dataset.groundShadowCasters=String(Array.from(localShadows).filter((v,i)=>i%4===2&&v>0).length);const vehicleLight=packVehicleLighting(buildings,electricInFlight(electricFlight)?streetTraffic.current:[car,...streetTraffic.current],player,detail&&!inside&&!inspection);
 gl.uniform4fv(locations.uniforms['reflectorBounds[0]'],vehicleLight.bounds);gl.uniform4fv(locations.uniforms['reflectorFacades[0]'],vehicleLight.facades);gl.uniform4fv(locations.uniforms['trafficLights[0]'],vehicleLight.traffic);cameraZoom=approachVelocity(cameraZoom,zoom*(driving&&!inside&&!reducedFX&&car.braking?.95:1),12,cameraDt);if(inside||driving||overview||wideView||flying(flight)||inspection||screenActive||introCamera)streetCameraDistance=null;let center,eye,eyeView=false,streetCinematic=false,fov=inside?.room.architecture==='museum-corridor'?Math.PI/2.75:Math.PI/3;
 const focus=inspection&&inspectionBounds?isolatedInspectionPose(inspectionBounds,inspectionZoom,w/h):null;
 if(focus){({center,eye,fov}=focus)}
 else if(screenActive&&inside){({center,eye}=terminalCameraPose(inside.room,w/h));fov=Math.PI/3;}
 else if(inside?.stair){const plan=inside.stair.plan;({center,eye,fov,eyeView}=enclosedConnectorCamera({player,yaw,zoom:cameraZoom,aspect:w/h,walkable:(x,z,r)=>connectorWalkable(plan,x,z,r),height:x=>connectorHeight(plan,x),firstPerson:interiorEye,elevation:lookElevation}));}
 else if(!inside&&!driving&&!overview&&!wideView&&Math.abs(Math.sin(yaw/2))>.99&&Math.hypot(player.x-silverMoon.door.x,player.z-silverMoon.door.z)<7){
   streetCinematic=true;const portrait=w/h<1;
  center=[player.x,portrait?12.4:8.8,player.z+27];
  eye=[player.x,portrait?5.25:4.65,player.z-(portrait?13:12)];
  if(portrait)fov=Math.PI/2.5;
 }
 else if(overview||wideView){
  const distance=(inside?Math.max(17,inside.room.depth*1.12):overview?255:driving?18:16)*cameraZoom;
  center=inside?[0,1.2,0]:overview?[0,0,(bounds.minZ+bounds.maxZ)/2]:[player.x,1.65,player.z];
  const angle=inside?Math.max(-.75,Math.min(.75,yaw)):yaw;
  eye=[center[0]+Math.sin(angle)*distance,center[1]+distance*(inside?.74:overview?.88:driving?.36:.43),center[2]+Math.cos(angle)*distance];
 }else{
  const room=inside?.room??null;
  if(room)({center,eye,fov,eyeView}=enclosedRoomCamera({player,yaw,zoom:cameraZoom,room,aspect:w/h,elevation:lookElevation,jump:jump.height,firstPerson:interiorEye,continuous:!!inside.museum}));
  else {const streetFrame=followCamera({player,yaw,zoom:cameraZoom,driving,aspect:w/h,isBlocked:(x,z)=>blocked(x,z,.18),previousDistance:streetCameraDistance,dt:cameraDt});({center,eye}=streetFrame);if(!driving&&!flying(flight)){streetCameraDistance=streetFrame.distance;center[1]+=jump.height*.45;eye[1]+=jump.height*.35;}}
  if(!inside&&!driving&&!flying(flight)&&!inspection&&lookElevation===null){const frame=stadiumFraming(buildings.find(b=>b.id==='venues'),player,yaw,w/h);if(frame){streetCinematic=true;center[1]+=frame.rise;center[2]-=frame.depth;fov=frame.fov;}}
 }
 if(!inside&&!driving&&!overview&&!wideView){const raised=worldGround(player);center[1]+=raised;eye[1]+=raised;const lunarEye=lunarGround({x:eye[0],z:eye[2]});if(lunarEye!==null)eye[1]=Math.max(eye[1],lunarEye+1.65);if(onAntibes()){const surface=antibesWorldGround({x:eye[0],z:eye[2]},antibesState);if(surface)eye[1]=Math.max(eye[1],surface.groundY+1.65);}
  if(!flying(flight)&&!inspection&&lookElevation===null){const frame=waterMemoryFraming(player,yaw,w/h)||waterMemoryBridgeFraming(player,yaw,eye,center,w/h);if(frame){streetCinematic=true;eye=eye.map((v,i)=>v*(1-frame.blend)+frame.eye[i]*frame.blend);center=center.map((v,i)=>v*(1-frame.blend)+frame.center[i]*frame.blend);fov=fov*(1-frame.blend)+frame.fov*frame.blend;}}
 }
 if(flying(flight)&&!inside&&!overview){({center,eye}=eagleCameraFrame(center,eye,flight,wideView,blocked));const lunarFlightEye=lunarGround({x:eye[0],z:eye[2]});if(lunarFlightEye!==null)eye[1]=Math.max(eye[1],lunarFlightEye+1.65);if(onAntibes()){const surface=antibesWorldGround({x:eye[0],z:eye[2]},antibesState);if(surface)eye[1]=Math.max(eye[1],surface.groundY+1.65);}}
 if(!inside&&!driving&&!flying(flight)&&!overview&&!wideView&&!inspection&&lookElevation===null){const pathView=secretPathFraming(player,yaw,secretPathSession,w/h);if(pathView){streetCinematic=true;eye=eye.map((v,i)=>v*(1-pathView.blend)+pathView.eye[i]*pathView.blend);center=center.map((v,i)=>v*(1-pathView.blend)+pathView.center[i]*pathView.blend);fov=fov*(1-pathView.blend)+pathView.fov*pathView.blend;}}
 if(electricInFlight(electricFlight)&&!inside&&!overview){center[1]+=electricFlight.height;eye[1]+=electricFlight.height;}
 // Preserve the exact old camera for every authored framing/transition above.
 const ordinaryWalk=streetWalkCameraEligible({inside:!!inside,driving,flying:flying(flight),electric:electricInFlight(electricFlight),overview,wide:wideView,inspection:!!inspection,screen:screenActive,intro:!!introCamera,film:!!film,conversation:!!conversationScene,recovery:!!recovery,special:streetCinematic});
 if(ordinaryWalk){const streetPose=streetWalkCamera({player,yaw,zoom:cameraZoom,aspect:w/h,ground:.15+worldGround(player),jump:jump.height,firstPerson:streetEye,isBlocked:(x,z)=>blocked(x,z,roomDoorCameraClearance(w/h)),groundAt:(x,z)=>.15+worldGround({x,z}),previousDistance:streetWalkDistance,dt:cameraDt,elevation:lookElevation});({center,eye,fov,eyeView}=streetPose);streetWalkDistance=streetPose.distance;}
 else{streetWalkDistance=null;if(!inside&&!overview&&!inspection&&!screenActive&&lookElevation!==null)center=aimElevation(center,eye,lookElevation);}
 if(introCamera){({center,eye,fov}=introCamera);eyeView=false;}
 if(conversationScene&&$('talkDialog').open){const shot=conversationCamera(w/h);if(shot){({center,eye,fov}=shot);eyeView=false;}}
 interiorDoorCutaway=!!inside&&!inside.stair&&eye[2]>=inside.room.depth/2-.16;
 canvas.dataset.waterMemoryGround=(!inside?waterMemoryGround(player):0).toFixed(3);
 if(!inside&&waterMemoryNear(player)){const q=waterMemoryLocal(player);canvas.dataset.waterMemoryX=q.x.toFixed(3);canvas.dataset.waterMemoryY=q.y.toFixed(3)}else{delete canvas.dataset.waterMemoryX;delete canvas.dataset.waterMemoryY;}
 canvas.dataset.antibesGround=(!inside?antibesWorldGround(player,antibesState)?.groundY??0:0).toFixed(3);canvas.dataset.jumpHeight=jump.height.toFixed(3);canvas.dataset.jumpBuffered=String(jumpBuffer>0);canvas.dataset.playerSpeed=Math.hypot(walkX,walkZ).toFixed(3);
 canvas.dataset.flightTrialPhase=flightTrial.phase;canvas.dataset.flightTrialCount=String(flightTrial.count);canvas.dataset.electricFlightMode=electricFlight.phase;canvas.dataset.electricFlightHeight=electricFlight.height.toFixed(3);canvas.dataset.electricFlightX=car.x.toFixed(3);canvas.dataset.electricFlightZ=car.z.toFixed(3);canvas.dataset.electricFlightSpeed=car.speed.toFixed(3);
 canvas.dataset.flightHeight=flight.height.toFixed(3);canvas.dataset.flightMode=flight.mode;canvas.dataset.eagleEnergy=eagleEnergy.toFixed(1);canvas.dataset.eaglePower=(flight.power||0).toFixed(3);canvas.dataset.eagleVerticalSpeed=(flight.vy||0).toFixed(3);
 const harness=eagleFlightPose(flight,elapsed,reducedFX);canvas.dataset.eagleBeat=harness.beat.toFixed(4);canvas.dataset.eagleArmElevation=harness.armElevation.toFixed(4);
 const renderedCamera=conversationScene?'dialogue':eyeView?'eyes':wideView||overview?'wide':'follow',cameraChanged=canvas.dataset.cameraMode!==renderedCamera;
 canvas.dataset.cameraMode=renderedCamera;
 canvas.dataset.cameraStreetFraming=streetCinematic?'authored':ordinaryWalk?'walk':'other';
 canvas.dataset.cameraRequested=wideView||overview?'wide':inside?interiorEye?'eyes':'follow':outdoorEyeControlAvailable()&&streetEye?'eyes':'follow';
 canvas.dataset.cameraFallback=String(eyeView&&(inside?!interiorEye:ordinaryWalk&&!streetEye));
 if((cameraChanged||$('eyeView').hidden===(!!inside||outdoorEyeControlAvailable()))&&!inspection&&!screenActive&&!introCamera&&!film)updateCameraControls();
 canvas.dataset.cameraEye=eye.map(n=>n.toFixed(3)).join(',');
 canvas.dataset.cameraElevation=String(Math.round(cameraElevation(center,eye)*180/Math.PI));
 gl.uniform3fv(locations.uniforms.eyePos,eye);gl.uniform3fv(locations.uniforms.mood,inside?((inside.room.archiveScene||inside.room.materialScene)?[1.16,1.10,1.04]:districtLight(inside.b.group)):[1,1,1]);gl.uniform1f(locations.uniforms.interior,inside?1:0);const ceilingLights=ceilingVisible(inside?.room,eye,{wide:wideView||overview,stair:!!inside?.stair,inspection:!!inspection||screenActive});bindRoomLight(undefined,ceilingLights);
 if(indoorContacts){
  const packed=packInteriorContacts(inside.room,player,interiorResidents(),roomLightBuffer,{low:!detail,lift:jump.height});
  gl.uniform4fv(locations.uniforms['shadowCasters[0]'],packed);
  canvas.dataset.groundShadowCasters=String(Array.from(packed).filter((v,i)=>i%4===2&&v>0).length);
 }
 const v=camera(eye,center),p=perspective(w/h,fov);
 const u=locations.uniforms;
 gl.uniform1i(u.solarShadowMap,1);gl.uniform1f(u.solarShadowReady,0);
 const solarEligible=!waterMemoryNear(player)&&!onAntibes()&&solarShadowEligible({quality:qualityMode,renderScale,inside:!!inside,overview,cinematic:!!introCamera||!!film||!!inspection,reduced:reducedFX,daylight:d,sun:sun.direction,width:w,height:h});
 if(solarEligible&&!solarShadowAttempted){solarShadowAttempted=true;solarShadow=createSolarShadow(gl);}
 const solarReady=solarEligible&&solarShadow&&solarShadow.update(solarShadowFrame(player,sun.direction),world);
 if(solarReady)solarShadow.bind(u,true);
 canvas.dataset.solarShadow=solarReady?'static-depth-pcf':'analytic';
 canvas.dataset.solarShadowTriangles=String(solarReady?solarShadow.status().triangles:0);
 gl.uniform1f(u.canalReflectionPass,0);gl.uniform1f(u.canalReflectionReady,0);gl.uniform1i(u.canalReflectionMap,4);
 canalReflection?.disable();let reflected=false;
 if(canalReflectionEnabled&&canalReflection&&canalReflectionEligible({
  near:waterMemoryNear(player),original:!!waterMemoryBuffer&&canvas.dataset.waterMemoryModel==='original',
  inside:!!inside,overview,inspection:!!inspection,cinematic:!!introCamera||!!film,
  quality:qualityMode,renderScale:reducedFX?0:renderScale,eye
 })){
  try{
   gl.uniformMatrix4fv(u.proj,false,p);
   reflected=canalReflection.render({view:v,eye,width:w,height:h,sky,draw:({view,eye})=>{
    gl.uniform1f(u.canalReflectionPass,1);gl.uniform1f(u.canalReflectionReady,0);
    gl.uniformMatrix4fv(u.v,false,view);gl.uniform3fv(u.eyePos,eye);
    drawMesh(waterMemoryBuffer);
   }});
  }finally{
   gl.uniform1f(u.canalReflectionPass,0);gl.uniformMatrix4fv(u.v,false,v);
   gl.uniformMatrix4fv(u.proj,false,p);gl.uniform3fv(u.eyePos,eye);
  }
 }
 canalReflection?.bind(u.canalReflectionMap,u.canalReflectionReady,u.canalReflectionViewport,w,h,reflected);
 canvas.dataset.canalReflection=reflected?'planar-static':'analytic';
 if(inside||inspection||introCamera||film) museumPbr.ranges({eligible:false,ranges:null});const archivePbrActive=archivePilotFrame(v,p,w,h,eye,eyeView);gl.uniformMatrix4fv(locations.uniforms.v,false,v);gl.uniformMatrix4fv(locations.uniforms.proj,false,p);if(archivePbrActive){canvas.dataset.genesisState=genesisRenderer?JSON.stringify(genesisRenderer.status()):'fallback';canvas.dataset.genesisRendered='0';canvas.dataset.genesisLods='';canvas.dataset.genesisIds='';drawMarketScreens(v,p,eye)}else if(inspection&&inspectionBuffer){drawMesh(inspectionBuffer);updateMarketReadout([]);updateStreetInformation([]);canvas.dataset.streetPanelCount='0';canvas.dataset.interiorPanelCount='0'}else{if(inside?.museum&&!inside.stair){const frame=inside.museum.rooms[inside.room.zone],transform=a=>{const q=toMuseum(frame,{x:a[0],y:a[1],z:a[2]});return [q.x,q.y,q.z]},we=transform(eye);bindRoomLight(frame,ceilingLights);gl.uniform3fv(locations.uniforms.eyePos,we);gl.uniformMatrix4fv(locations.uniforms.v,false,camera(we,transform(center)));drawMesh(interiorBuffer);drawMuseumDoors();bindRoomLight(undefined,ceilingLights);gl.uniform3fv(locations.uniforms.eyePos,eye);gl.uniformMatrix4fv(locations.uniforms.v,false,v)}else {if(inside)drawMesh(interiorBuffer||world);else drawStaticWorld(v,p,{eye,sun:sun.direction,tint:sun.tint,sky,day:d});if(!inside){drawExteriorEntrances();drawWaterMemory();drawAntibes()}if(!inside&&draftBuffer)drawMesh(draftBuffer);if(inside&&!inside.retail)drawMuseumDoors()}drawInteriorCeiling(eye);update(actor,actorMesh(eyeView),gl.DYNAMIC_DRAW);drawMesh(actor);let genesisCount=0;if(genesisRenderer&&genesisQueue.length)try{genesisCount=genesisRenderer.draw(genesisQueue,{v,p,sun,eye,sky,daylight:d})}catch(error){genesisRenderer=null;console.warn('Genesis draw unavailable:',error?.message)}canvas.dataset.genesisState=genesisRenderer?JSON.stringify(genesisRenderer.status()):'fallback';canvas.dataset.genesisRendered=String(genesisCount);canvas.dataset.genesisLods=genesisQueue.map(x=>x.lod).join(',');canvas.dataset.genesisIds=genesisQueue.map(x=>x.index).join(',');if(inside?.stair){updateMarketReadout([]);updateStreetInformation([]);canvas.dataset.streetPanelCount='0';canvas.dataset.interiorPanelCount='0'}else if(!introCamera)drawMarketScreens(v,p,eye)}lc.clearRect(0,0,overlay.width,overlay.height);if(introCamera){$('worldScreen').hidden=true;return;}updateWorldScreen(v,p);if(inside&&!inside.stair&&!screenActive&&!inspection)drawRoomMarkers(v,p,overlay.width,overlay.height);
 if(!overview&&!inside&&!driving&&!opened)drawStreetEntrance(v,p,overlay.width,overlay.height,eye);
}
function drawStreetEntrance(v,p,w,h,eye){
 const store=!driving?nearbyShopping(player):null,shop=!driving?nearbyGardenKiosk(player):null;
 const sign=store?{id:store.service,name:store.name,near:true,anchor:[store.x,3.95,store.z+store.depth/2]}:shop?{id:shop.service,name:shop.name,near:true,anchor:[shop.kiosk.x,2.7,shop.kiosk.z]}:entrySign(localDraft?[...cityEntrances,localDraft]:cityEntrances,target,player,eye,blocked);
 // The stadium has four physical illuminated lintels and a direction in
 // the HUD; a second floating card would obscure the sign and mini-map.
 if((sign?.id==='venues'&&sign.near)||store?.id===BOOKSHOP_ID)return; // keep the physical shop sign and DOM source card unobstructed
 const point=sign&&projectMarker(sign.anchor,v,p,w,h);
 if(!point)return;
 const scale=w/Math.max(1,canvas.clientWidth),font=Math.max(9,12*scale);
 const info=sign.id==='venues'?null:placeInformation(placeCatalog,sign.id),caption=sign.near?sign.name:sign.name+' · '+sign.distance+' m';
 const rows=info?[caption,info.titleFr,'Source : '+info.source.name]:[caption],height=font*(rows.length*1.38+.35);
 lc.font='650 '+font+'px system-ui';lc.textAlign='center';lc.textBaseline='middle';
 const label=layoutMarkers([{...point,width:Math.min(265*scale,Math.max(...rows.map(t=>lc.measureText(t).width))+20*scale),height,active:sign.near}],w,h)[0];
 if(label){
  lc.fillStyle='rgba(12,21,27,.95)';lc.fillRect(label.x,label.y,label.width,label.height);
  lc.strokeStyle='#87fff0';lc.lineWidth=Math.max(1,scale);lc.strokeRect(label.x,label.y,label.width,label.height);
  rows.forEach((text,i)=>{lc.fillStyle=i===0?'#f7e9ca':i===1?'#8cfff0':'#e0e9ef';lc.fillText(text,label.x+label.width/2,label.y+font*(.87+i*1.38),Math.max(1,label.width-12*scale))});
 }
 lc.textBaseline='alphabetic';
}
function drawRoomMarkers(v,p,w,h){
 // Museum directions belong on the lintels and in the plan: no floating cards
 // over frames, visitors or architecture. Contextual actions remain in #near.
 if(inside.room.archiveScene||inside.room.architecture?.startsWith('museum-'))return;
 const scale=w/Math.max(1,canvas.clientWidth),font=Math.max(10,11*scale),height=font*1.55;
 const active=nearbyStation(inside.room,player),ready=nearTerminal(inside.room,player);
 lc.font='600 '+font+'px system-ui';lc.textAlign='center';lc.textBaseline='middle';
 const raw=stationPoints(inside.room).map((s,i)=>({...s,y:Math.max(.95,inside.room.objects[i].h+.25),text:(active?.id===s.id?'E · ':'')+(progress.inspected.includes(s.id)?'✓ ':'')+(localizedStudioStation(s,gameLocale.lang)?.label||s.label),active:active?.id===s.id&&!ready,done:progress.inspected.includes(s.id)}));
 if(!inside.room.lunarScene)raw.push({x:inside.room.terminal.x,z:inside.room.terminal.z,y:2.1,text:(ready?'E · ':'')+ht('wallTerminal'),active:ready,terminal:true});
 const portal=nearbyRoomPortal(inside.room,player);
 for(const q of inside.room.portals||[])raw.push({x:q.side?q.side*(inside.room.width/2-.45):q.x,z:q.z,y:q.side?2.45:1.55,text:(portal===q?'E · ':'')+(q.number?q.number+' · ':'')+q.label,active:portal===q});
 if(inside.room.exit&&(Math.cos(yaw)<-.35||nearMuseumExit(inside.room,player))){const e=inside.room.exit;raw.push({x:e.x,z:e.z,y:2.4,text:inside.b.id==='venues'&&!inside.retail?'Sortie · Porte '+gateLabel(inside.access):nearMuseumExit(inside.room,player)?'E · Sortir vers la rue':'Entrée · Rue',active:nearMuseumExit(inside.room,player)})}
 const loot=inside.room.mallScene||inside.room.lunarScene?null:treasureSpot(inside.room);if(loot)raw.push({...loot,y:1.55,text:(nearbyTreasure(inside.room,player)?'E · ':'')+(loot.kind==='key'?'Énigme':'Coffre'),active:!!nearbyTreasure(inside.room,player)});
 const markers=[];
 for(const a of raw){const pt=projectMarker([a.x,a.y,a.z],v,p,w,h);if(!pt)continue;markers.push({...a,...pt,worldX:a.x,worldZ:a.z,height})}
 for(const a of layoutMarkers(immersiveRoomMarkers(markers,player,w,scale,text=>lc.measureText(text).width),w,h)){lc.save();lc.direction=gameLocale.lang==='ar'?'rtl':'ltr';lc.shadowColor='rgba(0,0,0,.8)';lc.shadowBlur=Math.max(2,3*scale);lc.strokeStyle='rgba(10,9,16,.85)';lc.lineWidth=Math.max(1,2*scale);lc.strokeText(a.text,a.x+a.width/2,a.y+a.height/2,Math.max(1,a.width-8*scale));lc.fillStyle=a.active||a.terminal?'#e1ff9d':a.done?'#8be2ac':'#fff';lc.fillText(a.text,a.x+a.width/2,a.y+a.height/2,Math.max(1,a.width-8*scale));lc.restore()}
 lc.textBaseline='alphabetic';
}
const mapExtent=()=>antibesState?.active&&(onAntibes()||isAntibesTarget(target?.id))?antibesState.extent:[bounds.minX,bounds.minZ,bounds.maxX,lunarRegion(player)||isLunarTower(target?.id)?LUNAR_EXTENT[3]:bounds.maxZ];
const mx=x=>{const b=mapExtent();return (x-b[0])/(b[2]-b[0])*map.width},mz=z=>{const b=mapExtent();return (z-b[1])/(b[3]-b[1])*map.height};
function mapExitMarker(ctx,x,z){
 ctx.fillStyle='#ffcb84';ctx.strokeStyle='#191424';ctx.lineWidth=1;ctx.beginPath();
 ctx.moveTo(x,z-5);ctx.lineTo(x+5,z);ctx.lineTo(x,z+5);ctx.lineTo(x-5,z);ctx.closePath();ctx.fill();ctx.stroke();
}
function museumMap(r){
 const corridor=r.zone==='hall',k=Math.min((map.width-42)/r.width,(map.height-30)/r.depth);
 const X=x=>map.width/2+x*k,Z=z=>map.height/2+z*k;
 mc.fillStyle='#181424';mc.fillRect(0,0,map.width,map.height);
 mc.fillStyle='#30243c';mc.strokeStyle='#e2bb8b';
 mc.fillRect(X(-r.width/2),Z(-r.depth/2),r.width*k,r.depth*k);
 mc.strokeRect(X(-r.width/2),Z(-r.depth/2),r.width*k,r.depth*k);
 if(corridor){mc.fillStyle='#4b3653';mc.fillRect(X(-1.35),Z(-r.depth/2),2.7*k,r.depth*k)}
 mc.font='bold 11px system-ui';mc.textAlign='center';mc.textBaseline='middle';
 for(const q of r.portals){const x=q.side?X(q.side*r.width/2):X(q.x),y=Z(q.z);
  mc.fillStyle='#e4c592';mc.fillRect(x-9,y-7,18,14);mc.fillStyle='#1f1720';
  mc.fillText(q.number||'↩',x,y);
 }
 if(r.exit){mapExitMarker(mc,X(r.exit.x),Z(r.exit.z));mc.fillStyle='#e4c592';mc.fillText('SORTIE',X(r.exit.x),Z(r.depth/2)+8)}else{const ret=r.portals.find(q=>q.to==='hall');if(ret)mapExitMarker(mc,X(ret.x),Z(ret.z))}
 drawExitPath(mc,X,Z);
 mc.strokeStyle='#fff4df';mc.lineWidth=2;mc.beginPath();
 mc.moveTo(X(player.x),Z(player.z));mc.lineTo(X(player.x-Math.sin(yaw)*1.25),Z(player.z-Math.cos(yaw)*1.25));mc.stroke();
 directionArrow(mc,X(player.x),Z(player.z),heading,6);mc.lineWidth=1;
}
function sharedMuseumMap(world,p){
 const frames=Object.values(world.rooms),links=Object.values(world.links),w=map.width,h=map.height;
 const rects=frames.map(f=>{const a=toMuseum(f,{x:-f.room.width/2,z:-f.room.depth/2}),b=toMuseum(f,{x:f.room.width/2,z:f.room.depth/2});return {frame:f,x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z)}});
 const x0=Math.min(...rects.map(r=>r.x0)),x1=Math.max(...rects.map(r=>r.x1)),z0=Math.min(...rects.map(r=>r.z0)),z1=Math.max(...rects.map(r=>r.z1)),k=Math.min((w-18)/(x1-x0),(h-34)/(z1-z0)),X=x=>w/2+(x-(x0+x1)/2)*k,Z=z=>h/2+4+(z-(z0+z1)/2)*k;
 mc.fillStyle='#181424';mc.fillRect(0,0,w,h);
 for(const link of links){
  mc.strokeStyle=link.steps?'#d8b27b':'#77658d';mc.lineWidth=Math.max(2,2.24*k);mc.lineJoin='round';mc.beginPath();
  link.points.forEach((v,i)=>{if(i)mc.lineTo(X(v.x),Z(v.z));else mc.moveTo(X(v.x),Z(v.z))});mc.stroke();
  if(link.steps){mc.strokeStyle='#4b3540';mc.lineWidth=1;for(let i=0;i<link.steps;i+=3){const x=link.start+i*link.tread;mc.beginPath();mc.moveTo(X(x),Z(link.points[0].z)-k);mc.lineTo(X(x),Z(link.points[0].z)+k);mc.stroke()}}
 }
 mc.lineWidth=1;mc.textAlign='center';mc.textBaseline='middle';mc.font='bold 10px system-ui';
 for(const r of rects){
  const active=!inside.stair&&inside.room.zone===r.frame.room.zone,upper=r.frame.y>0;
  mc.fillStyle=active?'#655174':upper?'#58432f':'#30243c';mc.strokeStyle=active?'#fff4df':upper?'#d8b27b':'#ae94ce';
  mc.fillRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*k,(r.z1-r.z0)*k);mc.strokeRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*k,(r.z1-r.z0)*k);
  mc.fillStyle='#fff4df';mc.fillText(r.frame.room.number||(upper?'R+1':'RDC'),X(r.frame.x),Z(r.frame.z));
 }
 const hall=world.rooms.hall;
 if(hall?.room.exit){const exit=toMuseum(hall,hall.room.exit);mapExitMarker(mc,X(exit.x),Z(exit.z))}
 drawExitPath(mc,X,Z,inside.stair?p=>p:p=>toMuseum(world.rooms[inside.room.zone],p));
 const headingWorld=inside.stair?heading:heading+world.rooms[inside.room.zone].turn;
 mc.strokeStyle='#fff';mc.lineWidth=1.5;mc.beginPath();mc.moveTo(X(p.x),Z(p.z));mc.lineTo(X(p.x+Math.sin(headingWorld)*1.6),Z(p.z-Math.cos(headingWorld)*1.6));mc.stroke();
 directionArrow(mc,X(p.x),Z(p.z),headingWorld,6);
 mc.fillStyle='#e2bb8b';mc.font='10px system-ui';mc.fillText(p.y>0.01?'Altitude '+p.y.toFixed(2)+' m':'Rez-de-chaussée',w/2,11);mc.lineWidth=1;
}
function drawNotebookMap(){
 const exitGuide=currentExitGuide();map.dataset.exitGuide=exitGuide?.path.length?exitGuide.kind:'';map.dataset.exitGuidePoints=String(exitGuide?.path.length||0);
 // Local navigation telemetry also exposes the shared coordinate frame to
 // accessibility and browser checks; no movement or test-only controls.
 // A consistent read-only local position also supports the shaped room map.
 if(inside&&!inside.stair){Object.assign(map.dataset,{localX:String(player.x),localZ:String(player.z),localZone:inside.room.zone})}else for(const key of ['localX','localZ','localZone'])delete map.dataset[key];
 if(inside?.museum){const p=inside.stair?{x:player.x,z:player.z,y:connectorHeight(inside.stair.plan,player.x)}:toMuseum(inside.museum.rooms[inside.room.zone],player);
  Object.assign(map.dataset,{worldX:String(p.x),worldZ:String(p.z),worldY:String(p.y),zone:inside.stair?'passage:'+inside.stair.plan.zone:inside.room.zone});sharedMuseumMap(inside.museum,p);return;
 }else for(const key of ['worldX','worldZ','worldY','zone'])delete map.dataset[key];
 if(inside?.stair){const p=inside.stair.plan,w=map.width,h=map.height,x0=Math.min(...p.rects.map(r=>r[0])),x1=Math.max(...p.rects.map(r=>r[2])),z0=Math.min(...p.rects.map(r=>r[1])),z1=Math.max(...p.rects.map(r=>r[3])),k=Math.min((w-16)/(x1-x0),(h-12)/(z1-z0)),X=x=>w/2+(x-(x0+x1)/2)*k,Z=z=>h/2+(z-(z0+z1)/2)*k;mc.fillStyle='#181424';mc.fillRect(0,0,w,h);mc.fillStyle='#ba9970';for(const r of p.rects)mc.fillRect(X(r[0]),Z(r[1]),(r[2]-r[0])*k,(r[3]-r[1])*k);drawExitPath(mc,X,Z);directionArrow(mc,X(player.x),Z(player.z),heading,6);return}if(inside?.b.id==='museum'){museumMap(inside.room);return}if(inside){mc.fillStyle='#181424';mc.fillRect(0,0,map.width,map.height);const r=inside.room,k=Math.min((map.width-16)/r.width,(map.height-12)/r.depth),X=x=>map.width/2+x*k,Z=z=>map.height/2+z*k;mc.strokeStyle='#c8a9ff';if(formActive(r)){mc.beginPath();r.form.points.forEach(([x,z],i)=>i?mc.lineTo(X(x),Z(z)):mc.moveTo(X(x),Z(z)));mc.closePath();mc.stroke()}else mc.strokeRect(X(-r.width/2),Z(-r.depth/2),r.width*k,r.depth*k);mc.fillStyle='#a78bfa';for(const o of [...r.objects,...((r.assemblyDome||r.libraryScene||r.mallScene||r.lunarScene)?r.fixtures:[])])mc.fillRect(X(o.x-o.w/2),Z(o.z-o.d/2),o.w*k,o.d*k);if(r.mallScene){mc.strokeStyle='#c9ac73';mc.fillStyle='#ffe4ad';mc.font='8px sans-serif';for(const u of mallUnits){const [x0,z0,x1,z1]=u.rect;mc.strokeRect(X(x0),Z(z0),(x1-x0)*k,(z1-z0)*k);mc.fillText(u.id,X(u.door.x+(u.side*.4)),Z(u.z));}mc.save();mc.strokeStyle='#9bf1b4';mc.lineWidth=2;mc.beginPath();if(!currentExitGuide())mallNav.forEach((q,i)=>i?mc.lineTo(X(q.x),Z(q.z)):mc.moveTo(X(q.x),Z(q.z)));mc.stroke();mc.restore();}for(const s of stationPoints(r)){mc.fillStyle=progress.inspected.includes(s.id)?'#67c896':'#bf9aff';mc.fillRect(X(s.x)-2,Z(s.z)-2,4,4)}mc.fillStyle='#68d5df';for(const q of r.portals||[])mc.fillRect(X(q.x)-3,Z(q.z)-3,6,6);mc.fillStyle='#d5ff9b';if(!r.lunarScene)mc.fillRect(X(r.terminal.x)-3,Z(r.terminal.z)-3,6,6);const exit=r.exit||r.portals?.find(q=>q.to==='hall');if(exit)mapExitMarker(mc,X(exit.x),Z(exit.z));drawExitPath(mc,X,Z);directionArrow(mc,X(player.x),Z(player.z),heading,6);return}mc.fillStyle='#181424';mc.fillRect(0,0,map.width,map.height);for(const d of districts){mc.fillStyle='rgba(255,255,255,.035)';mc.fillRect(mx(d.rect[0]),mz(d.rect[1]),mx(d.rect[2])-mx(d.rect[0]),mz(d.rect[3])-mz(d.rect[1]))}for(const b of buildings){mc.fillStyle='rgb('+b.color.map(v=>Math.round(v*255)).join(',')+')';mc.fillRect(mx(b.x-b.w/2),mz(b.z-b.depth/2),mx(b.x+b.w/2)-mx(b.x-b.w/2),mz(b.z+b.depth/2)-mz(b.z-b.depth/2))}if(localDraft){const b=localDraft;mc.fillStyle='#d2eaa5';mc.fillRect(mx(b.x-b.w/2),mz(b.z-b.depth/2),mx(b.x+b.w/2)-mx(b.x-b.w/2),mz(b.z+b.depth/2)-mz(b.z-b.depth/2))}for(const a of civicLandmarks){mc.fillStyle='#dfbd82';mc.fillRect(mx(a.x-a.w/2),mz(a.z-a.depth/2),a.w/(bounds.maxX-bounds.minX)*map.width,a.depth/(bounds.maxZ-bounds.minZ)*map.height)}for(const s of shoppingSites){mc.fillStyle='#ffcb84';mc.fillRect(mx(s.x-s.w/2),mz(s.z-s.depth/2),s.w/(bounds.maxX-bounds.minX)*map.width,s.depth/(bounds.maxZ-bounds.minZ)*map.height)}for(const shop of gardenShops){mc.fillStyle='#ffcb84';mc.fillRect(mx(shop.kiosk.x)-1.5,mz(shop.kiosk.z)-1.5,3,3)}for(const p of freeParcels()){const [x0,z0,x1,z1]=p.rect;mc.strokeStyle='#8de5a0';mc.strokeRect(mx(x0),mz(z0),mx(x1)-mx(x0),mz(z1)-mz(z0))}mc.strokeStyle='#777283';mc.lineWidth=1;for(const road of roads){mc.beginPath();for(const [i,[x,z]] of road.path.entries())i?mc.lineTo(mx(x),mz(z)):mc.moveTo(mx(x),mz(z));mc.stroke()}mc.strokeStyle='#c2dba3';mc.lineWidth=2;mc.beginPath();mc.moveTo(mx(secretPathSite.startX),mz(secretPathCenter(secretPathSite.startX)));for(let i=1;i<=secretPathSession.open;i++){const x=secretPathSite.startX-i*SECRET_PATH_STEP;mc.lineTo(mx(x),mz(secretPathCenter(x)))}mc.stroke();mc.font='bold 8px sans-serif';mc.fillStyle='#c2dba3';mc.fillText('S',mx(secretPathSite.startX)-3,mz(secretPathCenter(secretPathSite.startX))-3);if(antibesState?.active&&(onAntibes()||target?.id===antibesSite.id)){mc.beginPath();ANTIBES_TRANSITION.points.forEach((q,i)=>i?mc.lineTo(mx(q.x),mz(q.z)):mc.moveTo(mx(q.x),mz(q.z)));mc.stroke();const [x0,z0,x1,z1]=ANTIBES_WORLD_RECT;mc.strokeRect(mx(x0),mz(z0),mx(x1)-mx(x0),mz(z1)-mz(z0));mc.fillText('Antibes',mx(x0)+1,mz(z1)+9);}for(const g of stadiumGates(buildings.find(b=>b.id==='venues'))){mc.fillStyle='#d5ff9b';mc.fillText(gateDirection(g),mx(g.door.x)-3,mz(g.door.z)+3)}for(const [i,w] of outdoorArtWorks.entries()){mc.fillStyle='#ffdea0';mc.fillText(String(i+1),mx(w.x)-2,mz(w.z)+3)}for(const site of exhibitionSites){mc.fillStyle='#ffdea0';mc.fillText(site.dir,mx(site.x)-3,mz(site.z)+3)}mc.strokeStyle='#e2d7ff';mc.lineWidth=1;mc.beginPath();mc.arc(mx(silverMoon.door.x),mz(silverMoon.door.z),3.7,0,Math.PI*2);mc.stroke();if(mapExtent()[3]>=LUNAR_EXTENT[3]){mc.strokeStyle='#c9ad84';mc.beginPath();mc.moveTo(mx(LUNAR_SEAM.x),mz(LUNAR_SEAM.z));mc.lineTo(mx(109),mz(119));mc.stroke();mc.fillStyle='#e2d7ff';for(const t of lunarTowers){mc.fillRect(mx(t.x)-3,mz(t.door.z)-3,6,6);}}mc.strokeStyle='#7edce8';mc.strokeRect(mx(-250),mz(-90),mx(-174)-mx(-250),mz(-62)-mz(-90));mc.fillStyle='#b9e7ef';mc.fillText('EAU',mx(waterMemorySite.door.x)-7,mz(waterMemorySite.door.z)-4);if(antibesState?.active&&mapExtent()===antibesState.extent)for(const area of antibesMapAreas(antibesState)){const [a,b,c,d]=area.rect;mc.fillStyle=area.color;mc.fillRect(mx(a),mz(b),mx(c)-mx(a),mz(d)-mz(b))}if(target){mc.fillStyle='#e1ff9d';mc.strokeStyle='#e1ff9d';mc.lineWidth=1.5;mc.beginPath();mc.arc(mx(target.door.x),mz(target.door.z),4.8,0,Math.PI*2);mc.stroke();mc.fillRect(mx(target.door.x)-1,mz(target.door.z)-1,2,2);if(route.length>1){mc.strokeStyle='#e1ff9d';mc.lineWidth=2;mc.beginPath();mc.moveTo(mx(route[0].x),mz(route[0].z));for(const p of route.slice(1))mc.lineTo(mx(p.x),mz(p.z));mc.stroke()}}const px=mx(player.x),pz=mz(player.z);mc.strokeStyle='#fff';mc.lineWidth=1.5;mc.beginPath();mc.moveTo(px,pz);mc.lineTo(px-Math.sin(yaw)*8,pz-Math.cos(yaw)*8);mc.stroke();directionArrow(mc,px,pz,heading,6)}
let cityAtlas=null,cityAtlasModule=null,cityAtlasAt=-Infinity;
// GPS is a separate manual visual waypoint. The story target, progress, save,
// player coordinates and all module/service controls remain authoritative.
function gpsRouteState(){
 const live=!!gl&&!!program;
 const restricted=!!overview||!!recovery||flying(flight)||electricInFlight(electricFlight)||isAirborne(jump)||onAntibes()||lunarRegion(player);
 return {player:{x:player.x,z:player.z},yaw,driving,live,paused:gameplayPaused(),time:elapsed,scope:inside?'room':restricted?'other':'street',insideId:inside?.b.id||null};
}
function gpsSnapshot(){
 const state=gpsRouteState(),lang=gameLocale.lang,floor=inside?.stair?chrome('floorPassage'):inside?.museum?(inside.museum.rooms[inside.room.zone]?.y>0?chrome('floorUpper'):chrome('floorGround')):null;
 const stadiumLabel=()=>{if(['fr','en'].includes(lang))return stadiumExitLabel(inside.b,inside.access,lang);const canonical=stadiumExitLabel(inside.b,inside.access,'fr');return canonical==='Sortie'?chrome('gateExit'):chrome('gateExit')+' · '+surface('gate'+gateDirection(inside.access)).text};
 const mapLabel=inside?(inside.b.id==='venues'&&!inside.retail&&!floor?stadiumLabel():placeName(inside.b)+(floor?' · '+floor:'')):onPromenade(player,antibesState)?chrome('mapTerraces')+' · '+chrome('mapNorth'):onAntibes()?'Antibes · '+chrome('mapNorth'):waterMemoryNear(player)?chrome('mapCanal')+' · '+chrome('mapNorth'):districtName(districtAt(player.x,player.z).id)+' · '+chrome('mapNorth');
 const story=narrativeStatus(progress);
 return {...state,lang:gameLocale.lang,visible:!$('miniMapPanel').hidden,mapLabel,mission:{done:story.done,total:story.total,next:story.next?.id||null},visited:progress.visited.length};
}
function minimap(){
 drawNotebookMap();
 updateDetailedAtlas();
 const panel=$('miniMapPanel'),mini=$('miniMap'),ctx=mini.getContext('2d');
 panel.hidden=!gl||!program||!!inspection||screenActive||(!$('city-directory').hidden)||!!cityAtlas?.open();
 cityGPS??=mountCityGps({nav:document.querySelector('.navigation-hud'),panel,canvas:mini,label:$('miniMapLabel'),snapshot:gpsSnapshot});
 const gps=cityGPS?.update(gpsSnapshot());
 if(panel.hidden||!ctx)return;
 if(inside){ctx.clearRect(0,0,mini.width,mini.height);const ratio=Math.min(mini.width/map.width,mini.height/map.height);
  ctx.fillStyle='#191728';ctx.fillRect(0,0,mini.width,mini.height);
  ctx.drawImage(map,(mini.width-map.width*ratio)/2,(mini.height-map.height*ratio)/2,map.width*ratio,map.height*ratio);
  // Current local map already shows position; compass remains a separate, readable marker.
  directionArrow(ctx,mini.width-15,15,heading,7);
 }else drawStreetMiniMap(ctx,{player,heading,roads:antibesState?.active?[...roads,{path:ANTIBES_TRANSITION.points.map(q=>[q.x,q.z])}]:roads,buildings:localDraft?[...buildings,localDraft]:buildings,shoppingSites:[...shoppingSites,...civicLandmarks],areas:[...(waterMemoryInView(player)?waterMemoryMapAreas:[]),...antibesMapAreas(antibesState)],route:gps?.manual?gps.route:route,target:gps?.manual?(['route','arrived'].includes(gps.state)?gps.target:null):target,entrances:stadiumGates(buildings.find(b=>b.id==='venues'))});
 const floor=inside?.stair?'Passage':inside?.museum?(inside.museum.rooms[inside.room.zone]?.y>0?'Étage 1':'RDC'):null;
 if(!cityGPS)$('miniMapLabel').textContent=inside?(floor?inside.b.name+' · '+floor:inside.b.id==='venues'?'Sortie · '+gateLabel(inside.access):inside.room.label||inside.b.name):onPromenade(player,antibesState)?'Terrasses · N ↑':onAntibes()?'Antibes · N ↑':waterMemoryNear(player)?'Canal · N ↑':'Quartier · N ↑';
}
function detailedAtlasSnapshot(){
 const live=!!gl&&!!program;
 if(inside){
  const room=inside.room,local=cityAtlasModule.localAtlasModel(room.lunarScene?{...room,form:null,terminal:null}:formActive(room)?room:{...room,form:null},inside.stair?[]:stationPoints(room),inside.stair?.plan);
  if(!local)return null;
  if(room.lunarScene)local.features=local.features.map(f=>f.id==='local-door:'+room.portals[0].to?{...f,x:room.portals[0].x,z:room.portals[0].z}:f);
  let residents=[];
  if(live&&!inside.stair&&!inspection){
   if(typeof interiorResidents==='function')residents=interiorResidents();
   else if(room.mallScene)residents=mallResidents(room,elapsed,player);
   else if(inside.b.id==='museum'){const a=museumArchivist(room,player,elapsed,reducedFX);if(a)residents=[{...a,id:'museum-archivist',name:typeof archivistName==='string'?archivistName:'Archiviste',important:true}]}
  }
  residents=residents.map((p,i)=>({...p,id:p.id||'local-resident-'+i,name:p.name||p.role||(i===0?'Guide du lieu':'Archiviste'),important:p.important||i>0&&!room.mallScene}));
  return {...local,route:currentExitGuide()?.path||[],scope:'room:'+inside.b.id+':'+(inside.stair?'passage:'+inside.stair.plan.zone:room.zone),title:inside.b.name+' · '+(inside.stair?'passage':room.title||room.zone),insideId:inside.b.id,player:{...player},heading,residents,live,paused:gameplayPaused(),routeEnabled:false};
 }
 const atlasBase=antibesState?.active?antibesState.extent:mapExtent(),extent=[atlasBase[0],atlasBase[1],atlasBase[2],Math.max(atlasBase[3],LUNAR_EXTENT[3])],gates=stadiumGates(buildings.find(b=>b.id==='venues')).map(g=>({id:'gate:venues:'+gateDirection(g),name:'Stade · porte '+gateLabel(g),door:g.door}));
 const extras=[{...silverMoon,kind:'landmark'},...lunarTowers.map(t=>({...t,route:!driving})),...canalStops.map(q=>({...q,kind:q.id===waterMemorySite.id?'landmark':'path',route:!driving})),{...secretPathSite,kind:'path'},{...physicsPractice,kind:'path'},...(antibesState?.active?[{...antibesSite,kind:'landmark',route:!driving}]:[]),...(promenadeTarget(antibesState)?[{...promenadeTarget(antibesState),kind:'path',route:!driving}]:[])];
 const paths=[...protectedRoadPaths(roads,blocked,blockedVehicle),{points:Array.from({length:secretPathSession.open+1},(_,i)=>{const x=secretPathSite.startX-i*SECRET_PATH_STEP;return {x,z:secretPathCenter(x)}}),color:'#acd78f'}];
 const features=cityAtlasModule.atlasFeatures({buildings,shoppingSites,gardenShops,landmarks:civicLandmarks,works:outdoorArtWorks,exhibitions:exhibitionSites,gates,extra:extras,draft:localDraft,shopRouteFor:shopRouteTarget,shopLabel:s=>shopName(s,gameLocale.lang),shopRoutingEnabled:!driving});
 paths.push({points:[LUNAR_SEAM,{x:109,z:119},{x:97,z:119},{x:97,z:123.05}],color:'#c9ad84'},{points:[{x:109,z:119},{x:121,z:119},{x:121,z:123.05}],color:'#c9ad84'});const regions=!!antibesState?.active;if(regions&&promenadeTarget(antibesState))paths.push({points:promenadeMapPath(antibesState),color:'#acd78f'});
 return {scope:regions?'antibes':'street',title:regions?'Culture City / Antibes':'Culture City · plan général',extent,features,districts,roads:regions?[...roads,{path:ANTIBES_TRANSITION.points.map(q=>[q.x,q.z]),width:4}]:roads,areas:[...(waterMemoryMapAreas||[]),...(regions?antibesMapAreas(antibesState):[])],parcels:freeParcels(),paths,player:{...player},heading,target,route,residents:live&&crowdTime===elapsed?crowdPose.map(p=>({...p,name:genesisCharacter(p.id)?.name||p.name||p.role||p.id})):[],live,paused:gameplayPaused(),routeEnabled:live};
}
function updateDetailedAtlas(force=false){
 if(!cityAtlas?.open())return;
 const now=performance.now();if(!force&&now-cityAtlasAt<250)return;cityAtlasAt=now;
 const model=detailedAtlasSnapshot();if(model)cityAtlas.update(model,now,force);
}
function releaseControlInput(){keys.clear();joystick.reset();releaseCaptures($('brake'),brakePointers);releaseCaptures($('jumpAction'),jumpHoldPointers);releaseCaptures($('jumpAction'),eagleFlapPointers);releaseCaptures(canvas,cameraPointers);drag=null;}
function clear(){releaseControlInput();playerLocomotion=null;entryAssist=null;if(inside)inside.portalAssist=null;jump=groundJump();jumpBuffer=0;keys.clear();brakePointers.clear();jumpHoldPointers.clear();streetCameraDistance=null;streetWalkDistance=null;eagleFlapPointers.clear();joystick.reset();car.speed=0;walkX=0;walkZ=0;carry=0;drag=null;cameraPointers.clear()}
function moonNearby(){return !inside&&!driving&&Math.hypot(player.x-silverMoon.door.x,player.z-silverMoon.door.z)<7}
function jumpCeiling(){
 if(flying(flight)||driving||recovery||lunarRegion(player)&&!inside||inside?.stair||inside?.b.id==='recovery-clinic'||!gl||!program)return 0;
 if(inside)return Math.max(0,Math.min(JUMP_MAX,(Number(inside.room.height)||0)-2.15));
 return blocked(player.x,player.z,2.1)?0:JUMP_MAX;
}
function flightBlocked(x,z){return lunarRegion({x,z})||antibesCollisionOverride({x,z},.65,antibesState,'flight')===true&&!!antibesState?.active||blocked(x,z,FLIGHT_CLEARANCE)||parkedCarBlocked(car,x,z)||streetTraffic.current.some(v=>Math.hypot(v.x-x,v.z-z)<3.15)}
function electricLandingClear(p){return electricFlightLandingClear(p,streetTraffic.current,streetCitizens(elapsed));}
function toggleElectricFlight(){
 if(gameplayPaused()||!driving||inside||!gl||!program||pageEmbed||overview||recovery||roadCondition.car<=0)return;
 const before=electricFlight,next=electricFlightToggle(before,car,electricAirway,electricLandingClear);
 if(!electricInFlight(before)&&electricInFlight(next)){delete car.obstruction;saveCheckpoint();electricLaunch={...car,speed:0};car.speed=0;lookElevation=null;keys.clear();joystick.reset();}
 if(flightTrial.phase==='ready')flightTrial=flightTrialCanRemainReady(car,before,electricAirway)?advanceFlightTrial(flightTrial,car,car,before,next,1/60):flightTrialIdle();
 else if(!electricInFlight(before)&&electricInFlight(next))flightTrial=flightTrialIdle();
 electricFlight=next;updateHud();
}
function flightCanStart(){return !inside&&!driving&&!recovery&&!overview&&!!gl&&!!program&&!gameplayPaused()&&!isAirborne(jump)&&roadCondition.person>0&&eagleEnergy>=15&&elapsed>=stumbleUntil&&!flightBlocked(player.x,player.z)}
function setLocalEagle(value){eagleEquipped=value===true;try{saveLocalEquipment(localStorage,eagleEquipped)}catch{}canvas.dataset.eagleEquipped=String(eagleEquipped);}
function requestEagle(){if(gameplayPaused())return;if(flying(flight)){flight=toggleFlight(flight,false);return}if(!flightCanStart())return;setLocalEagle(true);flight=toggleFlight(flight,true);lookElevation=null;walkX=walkZ=0;updateHud()}
function requestJump(){
 if(flying(flight)){if(!gameplayPaused()&&eagleEnergy>=15)flight=boostFlight(flight);return;}
 if(gameplayPaused()||overview||roadCondition.person<=0||(!inside&&elapsed<stumbleUntil))return;
 ({jump,buffer:jumpBuffer}=pressControlledJump(jump,jumpCeiling()));
}
function gameplayPaused(){return toolsOpen(document)||$('mallUnitDialog').open||$('commerceDialog').open||!!film||!!intro||$('talkDialog').open||$('parcelOfferDialog').open||$('moonInfoDialog').open||$('waterMemoryDialog').open||$('secretPathDialog').open||$('outdoorArtDialog').open||$('wardrobeDialog').open||$('artWallDialog').open||$('vendingDialog').open||!$('city-directory').hidden||$('treasureDialog').open||opened||moduleHost.active||screenActive||inspection||parentPaused||document.hidden}
function updateTerminalGuidance(){
 const guide=guidanceFor(inside?.b),desk=$('screenDesk'),limit=$('screenPurposeLimit');if(!inside)return;
 const text=guide?moduleLabels[guide.locale][0]+guide.action:inside.room.desk;if(desk.textContent!==text)desk.textContent=text;markModule(desk,guide?.locale);
 if(limit){limit.hidden=!guide;const note=guide?.limit||'';if(limit.textContent!==note)limit.textContent=note;markModule(limit,guide?.locale);}
}
function updateWorldScreen(v,p){const el=$('worldScreen'),hide=()=>{const focused=!screenActive&&el.contains(document.activeElement);el.hidden=true;if(focused)$('cityHudToolsSummary')?.focus({preventScroll:true})};if(!inside||inside.stair||inside.room.lunarScene||inspection){hide();return}const screenName=$('screenName'),name=placeName(inside.b),lang=gameLocale.lang;if(screenName.textContent!==name||screenName.lang!==lang||screenName.dir!==(lang==='ar'?'rtl':'ltr'))localizedElement('screenName',name,lang);const ready=canUseScreen(inside.room,player);if(!ready&&!screenActive){hide();return}updateTerminalGuidance();if(screenActive&&screenExpanded){el.hidden=false;return}const rect=canvas.getBoundingClientRect(),points=projectScreen(screenCorners(inside.room),v,p,rect.width,rect.height),transform=screenTransform(points,960,480);if(!transform){hide();return}el.style.transform=transform;el.hidden=false;el.classList.toggle('screen-distant',!ready&&!screenActive);$('screenActivate').disabled=!ready;localizedElement('screenActivate',ht('useWallTerminal'));}

function closeWorldScreen(){if(!screenActive)return;screenActive=false;screenExpanded=false;document.querySelector('.controls').inert=false;document.querySelector('.panel').inert=false;$('worldScreen').classList.remove('expanded');$('screenExpand').textContent='Agrandir le service';$('screenLive').removeAttribute('src');$('screenLive').hidden=true;$('screenWelcome').hidden=false;$('screenToolbar').hidden=true;clear();last=0;updateHud();mobileControls.syncInputState();$('enter').focus()}
function launchWorldScreen(){if(!inside||inside.stair||inspection||!canUseScreen(inside.room,player)||screenActive||moduleHost.active)return false;const t=moduleTarget(buildings,inside.b.id);if(!t)return false;if($('portal').open)$('portal').close();if(openNativeService(inside.b))return true;if(!gl||!canProjectTerminal(canvas.clientWidth,canvas.clientHeight,window.innerHeight))return moduleHost.open(t);const q=terminalCameraPose(inside.room,canvas.clientWidth/canvas.clientHeight);if(q.safe===false||!projectScreen(screenCorners(inside.room),camera(q.eye,q.center),perspective(canvas.clientWidth/canvas.clientHeight),canvas.clientWidth,canvas.clientHeight))return moduleHost.open(t);screenActive=true;document.querySelector('.controls').inert=true;document.querySelector('.panel').inert=true;clear();saveCheckpoint();$('screenWelcome').hidden=true;$('screenLive').hidden=false;$('screenLive').src=gameLocale.href(t.immersive);$('screenClassic').href=gameLocale.href(t.classic);$('screenToolbar').hidden=false;$('screenClose').focus();return true}
function storeGuidedJourney(id){
 guidedJourney=allLearningRoutes.some(j=>j.id===id)?id:null;
 try{localStorage.setItem(narrativeSeenKey,'1');if(guidedJourney)localStorage.setItem(journeyKey,guidedJourney);else localStorage.removeItem(journeyKey)}catch{}
 if(!guidedJourney){
  const current=new URL(location.href);
  if(current.searchParams.has('journey')){current.searchParams.delete('journey');history.replaceState(null,'',current.pathname+current.search+current.hash)}
 }
}
function nextJourneyPlace(id){
 const j=allLearningRoutes.find(j=>j.id===id),next=j&&journeyStatus(j,progress).next;
 return next?buildings.find(b=>b.id===next)||null:null;
}
const artxBlockKey='culture-city-artx-blocks-demo-v1';
let artxBlockTask=Promise.resolve(),pendingArtXP=null;
function refreshArtxLedger(){
 const ledger=culturalActivityLedger(progress,ids),points=ledger.total;
 const labels={visit:chrome('ledgerVisit'),mission:chrome('ledgerMission'),discovery:chrome('ledgerDiscovery')};
 const rows=ledger.rows.map(row=>{const el=document.createElement('li');el.textContent=labels[row.kind]+' : '+row.count+' · '+row.points+' XP';return el;});
 $('artxRows').replaceChildren(...rows);
 if(pendingArtXP===points)return;
 pendingArtXP=points;
 artxBlockTask=artxBlockTask.catch(()=>{}).then(async()=>{
  let blocks;
  try{blocks=JSON.parse(localStorage.getItem(artxBlockKey)||'[]');}
  catch{setChromeText($('artxBlocks'),gameLocale.lang,'ledgerUnreadable');return;}
  const entry=await addLocalActivityBlock(blocks,points);
  if(!entry.ok){setChromeText($('artxBlocks'),gameLocale.lang,'ledgerVerify');return;}
  try{if(entry.blocks.length!==blocks.length)localStorage.setItem(artxBlockKey,JSON.stringify(entry.blocks));}
  catch{setChromeText($('artxBlocks'),gameLocale.lang,'ledgerStorage');return;}
  const last=entry.blocks.at(-1);
  if(last){setChromeText($('artxBlocks'),gameLocale.lang,'localBlock',{height:last.height,digest:last.digest.slice(0,12),points:last.points,full:entry.full})}else setChromeText($('artxBlocks'),gameLocale.lang,'noBlock');
 });
}
let journeyStepSignature='';
function updateJournal(){
 missionJournal?.refresh();
 const j=allLearningRoutes.find(j=>j.id===activeJourney),s=j&&journeyStatus(j,progress),view=j?.id===NARRATIVE_ID?narrativeJourneyPresentation(progress,gameLocale.lang):null,story=view?.story||null;
 const nt=(k,v)=>narrativeText(gameLocale.lang,k,v);
 $('journeyLesson').textContent=view?.lesson||j?.lesson||nt('choose');
 $('journeyProgress').textContent=view?.progress||(s?(s.done+'/'+s.total+' missions'+(s.next?' · prochain lieu : '+buildings.find(b=>b.id===s.next).name:' · parcours terminé')):'');
 if(view){gameLocale.mark($('journeyLesson'));gameLocale.mark($('journeyProgress'))}else for(const id of ['journeyLesson','journeyProgress']){$(id).lang='fr';$(id).dir='ltr'}
 $('journeyProgress').hidden=!s;$('journeyNext').disabled=!s?.next;
 // Story advances only through a validated existing quiz. Other visits and
 // completed free-exploration quizzes remain visible and keep their XP.
 const steps=story?story.steps:j?journeyStepState(j,progress):[],signature=gameLocale.lang+'|'+j?.id+'|'+steps.map(x=>x.status).join(',');
 $('journeyDetails').hidden=!j;
 if(signature!==journeyStepSignature){journeyStepSignature=signature;const list=$('journeySteps');list.replaceChildren();
 for(const step of steps){const b=buildings.find(b=>b.id===step.id);if(!b)continue;const li=document.createElement('li'),label=document.createElement('div'),name=document.createElement('strong'),status=document.createElement('small'),go=document.createElement('button');name.textContent=story?narrativeMissionLabel(step,gameLocale.lang):step.index+' · '+placeName(b);status.textContent=story?placeName(b)+' · '+(step.status==='solved'?nt('solved'):step.status==='later'?nt('later'):step.reason):step.status==='solved'?'Quiz réussi':step.status==='visited'?'Visité · quiz à faire':'À découvrir';label.append(name,status);go.type='button';go.textContent=story&&step.status==='later'?nt('later'):story&&step.status==='solved'?nt('success'):nt('route');go.disabled=!!story&&step.id!==story.next?.id;go.setAttribute('aria-label',nt('routeTo',{place:placeName(b)}));if(story){gameLocale.mark(name);gameLocale.mark(status)}gameLocale.mark(go);go.onclick=()=>{if(story&&step.id!==narrativeStatus(progress).next?.id)return;storeGuidedJourney(j.id);target=b;refreshRoute(true);if(!gl||!program){$('accessiblePlace').value=b.id;$('accessibleTour').open=true;$('accessibleVisit').focus();return}setDrawer(false);updateHud()};li.append(label,go);list.append(li)}
 }

 $('journeyNext').textContent=view?.nextAction||(s?.done?nt('followNext'):nt('showRoute'));gameLocale.mark($('journeyNext'));
 setChromeText($('stationProgress'),gameLocale.lang,inside?'stationRoom':'stationCity',inside?{n:stationPoints(inside.room).filter(s=>progress.inspected.includes(s.id)).length}:{n:progress.inspected.length,total:buildings.reduce((count,b)=>count+roomZonesFor(b).length,0)*3});
}
function updateImpactHud(){
 const panel=$('impactHud'),visible=!inside&&!inspection&&(driving||roadCondition.person<100||roadCondition.car<100);
 panel.hidden=!visible;
 if(!visible)return;
 const condition='Forme '+roadCondition.person+' % · Carrosserie '+roadCondition.car+' %';
 if($('impactIntegrity').textContent!==condition)$('impactIntegrity').textContent=condition;
 const notice=roadHit&&(elapsed-roadHit.at<2.1||roadCondition.car===0||roadCondition.person===0)?roadHit.label:'';
 if($('impactStatus').textContent!==notice)$('impactStatus').textContent=notice;
 $('recoverImpact').hidden=roadCondition.person>0&&roadCondition.car>0;
}
function resetImpacts(){
 delete car.obstruction;
 flight=restingFlight();eagleEnergy=100; recovery=null;brakeNoticeUntil=0;electricFlight=electricGround();electricLaunch=null;flightTrial=flightTrialIdle();
 roadCondition={car:100,person:100};roadHit=null;carHitAt=footHitAt=-10;stumbleUntil=0;
 streetTraffic.reset();recoilingCitizens.clear();wheelSurfaceFX?.reset();
}
function updatePlaceInformation(){
 const plaque=$('placeInfo'),portal=$('portalPlaceInfo');
 // The nearest real doorway wins; retail uses its canonical service's facts.
 let p=null;
 if(!driving&&!recovery&&!overview&&!inspection&&!screenActive&&!inside?.stair){
  if(inside)p=inside.b;
  else if(!opened){
   const store=nearbyShopping(player),kiosk=nearbyGardenKiosk(player),near=nearest(player)?.building;
   p=store?{id:store.service,name:store.name}:kiosk?{id:kiosk.service,name:kiosk.name}:near;
  }
 }
 setPlaceInfoCard(plaque,placeCatalog,p?.id,p?placeName(p):'',gameLocale.lang);
 plaque?.toggleAttribute('data-bookshop-focus',!!(bookshopRole(inside?.room)||(!inside&&!driving&&nearbyShopping(player)?.id===BOOKSHOP_ID)));
 setPlaceInfoCard(portal,placeCatalog,opened?.id,opened?$('buildingName').textContent:'',gameLocale.lang);
}
function updateHud(){
 // Read-only presentation flag for contextual vehicle controls in the premium HUD.
 $('city-play').classList.toggle('game-hud-driving',driving);
 markModule($('mode'),'fr');
 const inElectric=electricInFlight(electricFlight),electricButton=$('electricFlightAction'),trialButton=$('flightTrialAction');
 const trialNearby=driving&&!inside&&!!gl&&!pageEmbed&&!overview&&!gameplayPaused()&&flightTrialCanStart(car,electricFlight,electricAirway);
 trialButton.hidden=!trialNearby&&!flightTrialActive(flightTrial);trialButton.disabled=gameplayPaused();
 electricButton.hidden=!driving||!!inside||!gl||pageEmbed;electricButton.disabled=gameplayPaused()||overview||roadCondition.car<=0;
 electricButton.setAttribute('aria-pressed',String(inElectric));
 $('introOpen').disabled=!!inside||!gl||!program||pageEmbed||driving||!!recovery||flying(flight)||isAirborne(jump);$('filmOpen').disabled=$('introOpen').disabled||!genesisRenderer;
 if(inside)delete canvas.dataset.practicePhysics;
 document.body.toggleAttribute('data-archive-room',Boolean((inside?.room.archiveScene||inside?.room.materialScene)&&!inside?.stair));
 updatePlaceInformation();
 updateImpactHud();
 $('eagleAction').hidden=!!inside||driving||!gl; $('eagleAction').disabled=flight.mode==='landing'||!flying(flight)&&!flightCanStart(); syncTravelButtons(document,gameLocale.lang,{eagle:flying(flight)?flight.mode==='landing'?'landing':'flying':'idle',electric:electricFlight.phase==='landing'?'landing':inElectric?'flying':'idle',trial:flightTrialActive(flightTrial)}); $('eagleAction').setAttribute('aria-pressed',String(flying(flight)));
 $('jumpAction').textContent=flying(flight)?gameLocale.t('flap'):gameLocale.t('jump');$('jumpAction').setAttribute('aria-label',flying(flight)?gameLocale.t('flapAria'):gameLocale.t('jumpAria')); $('jumpAction').disabled=flying(flight)?(flight.mode==='landing'||eagleEnergy<15):jumpCeiling()<.18||overview||gameplayPaused()||roadCondition.person<=0;
 $('muralOpen').hidden=!!inside||!!inspection||screenActive||driving||!nearest(player);
 $('artWallButton').hidden=!artWallFrames(inside?.room).length||!!inspection||screenActive;
 if($('artWallDialog').open&&artWallRows.filter(row=>activeArtRow(row)).map(row=>row.listingId).join(',')!==artDialogSignature)updateArtDialog();
 $('galleryWorkshop').hidden=!inside||!hasGalleryWorkshop(inside.b.id)||!!inspection;
 $('parcelOfferButton').hidden=!!inside||driving||flying(flight)||pageEmbed||!freeParcelHere();
 $('cityCommerce').hidden=pageEmbed||!inside||inside.b.id!=='market'||!!inside.stair||!!inspection||screenActive;
 $('stadiumAction').hidden=inside?.b.id!=='venues'||inside.room.zone!=='hall'||!!inspection||screenActive||!!inside.stair||!!inside.room.mallScene&&!mallInForum(inside.room,player);
 if(inspection)return;
 const brakeLabel=driving?gameLocale.t('brake'):gameLocale.t('run');
 if($('brake').textContent!==brakeLabel)$('brake').textContent=brakeLabel;
 const citizen=!inside&&!driving?nearestCrowdCitizen(player,streetCitizens(elapsed)):null;
 const archivistNearby=!!(gl&&program&&inside?.b.id==='museum'&&!inside.stair&&!screenActive&&museumArchivist(inside.room,player,elapsed,reducedFX)?.close);
 const intelligenceNearby=gl&&program&&inside&&!inside.stair&&!screenActive?intelligenceResident(inside.room,player,elapsed,reducedFX):null;
 $('talk').disabled=!citizen&&!archivistNearby&&!intelligenceNearby?.close;
 const academyTeacher=academyResident(citizen),talkLabel=intelligenceNearby?.close?'Parler à '+intelligenceNearby.name+' · G':archivistNearby?'Parler à l’Archiviste · G':academyTeacher?gameLocale.t('study'):gameLocale.t('talk');
 if($('talk').textContent!==talkLabel)$('talk').textContent=talkLabel;
 $('talk').setAttribute('aria-label',intelligenceNearby?.close?'Parler à '+intelligenceNearby.name:archivistNearby?'Parler à '+archivistName:academyTeacher?'Étudier avec '+academyTeacher.name+' · '+academyTeacher.role:gameLocale.t('talkAria'));if((inside||driving)&&suggestedPlace){suggestedPlace=null;$('talkRoute').hidden=true;$('talkMessage').textContent=''}const cue=!inside&&target&&!overview?navigationCue(player,route,yaw,driving):null;const exitCue=exitGuideLabel();const label=localizedGuidance(target,{cue,routeReady:route.length>1,inside:inside?.b.id,arrived:!inside&&!!target&&(target.shop?!driving&&atShop(target,player):Math.hypot(player.x-target.door.x,player.z-target.door.z)<(driving?4:target.id?.startsWith('canal-') ? .9 : 3.5))},gameLocale.lang,placeName(target));const terminalCue=!exitCue?terminalGuideLabel():'';const narrativeStep=guidedJourney===NARRATIVE_ID?narrativeStatus(progress).next:null;const routeLabel=exitCue?label+' · '+exitCue:terminalCue?label+' · '+terminalCue:label;const fullLabel=narrativeStep?narrativeText(gameLocale.lang,'mission')+' '+narrativeStep.index+'/48 · '+routeLabel:routeLabel;const compactNative=!!gl&&!!program&&!pageEmbed&&!$('city-play').classList.contains('expanded-native-actions');
 const simpleGuide=compactNative&&!overview&&!driving&&!flying(flight)&&!inElectric&&!recovery&&!inside?.stair&&!inside?.room.mallScene&&!inside?.room.lunarScene&&inside?.b.id!=='museum'&&inside?.b.id!=='recovery-clinic'&&!activePremiumRoom()&&(!target||(!target.parcel&&!target.openAir&&(!target.shop||target.indoor)));
 const navCue=$('navigationCue');let nextLabel=fullLabel;
 if(simpleGuide){const quick=compactCityGuidance({target,name:placeName(target),insideId:inside?.b.id,insideName:inside?placeName(inside.b):'',cue,arrived:!inside&&!!target&&(target.shop?!driving&&atShop(target,player):Math.hypot(player.x-target.door.x,player.z-target.door.z)<(driving?4:target.id?.startsWith('canal-')?.9:3.5)),routeReady:route.length>1,mission:narrativeStep,exitCue,terminalCue},gameLocale.lang);nextLabel=quick.title+'\n'+quick.action;}
 navCue.toggleAttribute('data-quick-guide',simpleGuide);if(navCue.textContent!==nextLabel)localizedElement('navigationCue',nextLabel);
 const help=$('cityQuickHelp');help.hidden=!simpleGuide||!!inside||!!progress.visited.length;const labels=quickGuideLabels(gameLocale.lang,window.matchMedia('(pointer:coarse)').matches);if(!help.hidden&&help.textContent!==labels.controls)localizedElement('cityQuickHelp',labels.controls);
 $('city-directory').toggleAttribute('data-quick-menu',compactNative);const menuLabel=$('menuToggle').querySelector('span'),menuText=compactNative?labels.map:gameLocale.t('notebook');if(menuLabel&&menuLabel.textContent!==menuText)menuLabel.textContent=menuText;
 const rs=$('renderStatus'),policy=$('cityQuickPolicy'),rendered=rs.dataset.statusKey==='rendered';policy.hidden=!rendered||!simpleGuide;if(rendered){const full=ht('rendered');const display=simpleGuide?full.split(' · ')[0]:full;if(rs.textContent!==display)localizedElement('renderStatus',display);if(!policy.hidden&&policy.textContent!==full)localizedElement('cityQuickPolicy',full);}const hour=Math.floor(daylightTime(elapsed).hour);localizedElement('clock',ht('gameTime',{hour:String(hour).padStart(2,'0')}));localizedElement('progress',ht('progress',{xp:xp(progress),visits:progress.visited.length,places:ids.length,solved:progress.solved.length,missions:Object.keys(quests).length}));
 if(recovery){
  $('mode').textContent='Chute';$('near').textContent='Secours · transfert vers l’hôpital';
  $('enter').disabled=true;$('vehicle').disabled=true;$('talk').disabled=true;return;
 }
 if(inside?.b.id==='recovery-clinic'){
  $('district').textContent=clinicBuilding.name;$('mode').textContent='Salle de réveil';
  $('near').textContent='Rétabli · progression conservée';
  $('navigationCue').textContent='Hôpital · reprends la visite quand tu es prêt';
  $('enter').disabled=false;$('enter').textContent=gameLocale.t('exitKey');$('talk').disabled=true;return;
 }
 const inMuseum=inside?.b.id==='museum',presentation=mapPresentation({building:inside?.b.id||null,shared:!!inside?.museum,stair:!!inside?.stair,museum:inMuseum});
 const mapKind=presentation.id==='street'?'City':presentation.id.endsWith(':passage')?'Passage':presentation.id.endsWith(':shared')?(inMuseum?'Museum':'Building'):'Room';const mapTitle=ht('map'+mapKind),mapKey=ht('map'+(mapKind==='Museum'&&inside?.museum?'Building':mapKind)+'Key');
 if(map.dataset.presentation!==presentation.id||map.dataset.presentationLocale!==gameLocale.lang){
  map.dataset.presentation=presentation.id;map.dataset.presentationLocale=gameLocale.lang;$('museumPlan').hidden=!inMuseum;localizedElement('mapTitle',mapTitle);
  $('city-directory').classList.toggle('museum-directory',inMuseum);$('cityMapLegend').hidden=!presentation.legend;
  localizedElement('mapEyebrow',ht(mapKind==='City'?'mapUrban':'mapIndoor'));localizedElement('mapKey',mapKey);
  $('map').setAttribute('aria-label',mapTitle+' · '+mapKey);
  $('menuToggle').setAttribute('aria-label',mapTitle+' · '+gameLocale.t('notebook'));
  map.height=presentation.height;
 }
 const mapGuideKey=mapKey+(exitCue?' '+ht('mapExitKey'):'');if($('mapKey').textContent!==mapGuideKey)localizedElement('mapKey',mapGuideKey);
 if(inMuseum){
  const r=inside.room,position=(r.floor?'Étage 1':'RDC')+' · '+museumLocation(r,player);
  const missionCue=waveCompleted?'':r.zone==='hall'?' · Mission : porte 01':r.zone==='wing'?' · Cherche le cartel à droite':'';
  const museumCue=(narrativeStep?'Mission '+narrativeStep.index+'/48 · ':'')+position+missionCue+(target&&target.id!=='museum'?' · après la sortie : '+target.name:'')+(exitCue?' · '+exitCue:terminalCue?' · '+terminalCue:'');
  if($('navigationCue').textContent!==museumCue)$('navigationCue').textContent=museumCue;
  if($('museumPosition').textContent!==position)$('museumPosition').textContent=position;
 }
 if(inside?.stair){const plan=inside.stair.plan,landing=connectorLanding(inside.museum,plan,player);$('artWallButton').hidden=true;$('galleryWorkshop').hidden=true;localizedElement('district',placeName(inside.b));$('mode').textContent=plan.steps?'Escalier · '+connectorHeight(plan,player.x).toFixed(2)+' m':'Passage · galerie';$('near').textContent=landing?'E · Rejoindre le palier':'Monter ou descendre à pied';$('enter').disabled=!landing;$('enter').textContent='Palier · E';$('waypoint').textContent=plan.steps?'RDC ↔ Étage 1':'Couloir ↔ Galerie';$('museumPosition').textContent=$('mode').textContent;$('navigationCue').textContent=exitCue||(plan.steps?'Suivre les marches':'Suivre le passage');return}
 if(inside?.room.mallScene){const r=inside.room,unit=mallNearUnit(r,player),at=mallUnitAt(r,player),forum=mallInForum(r,player),exit=nearMuseumExit(r,player),ready=forum&&nearTerminal(r,player),station=forum&&nearbyStation(r,player);$('district').textContent='Galerie des Horizons';$('mode').textContent='RDC · '+(forum?'Forum des spectacles':at?at.id+' · '+at.name:'Atrium marchand');$('near').textContent=exit?'E · Sortir vers la rue':unit?'E · Fiche du local '+unit.id:ready?'E · Service du Forum':station?'E · '+station.label:forum?'Forum · terminal au fond':'8 locaux de projet · entre par les portes ouvertes';$('enter').disabled=screenActive||(!exit&&!unit&&!ready&&!station);$('enter').textContent=exit?gameLocale.t('exitKey'):unit?'Fiche · E':ready?'Forum · E':station?gameLocale.t('discover'):gameLocale.t('interact');mallNavigation();const goal=mallStop(mallDestination),arrived=mallDestination==='GH-04'?unit?.id==='GH-04':ready;$('waypoint').textContent=(arrived?'Arrivée · ':'RDC · ')+goal.name;$('navigationCue').textContent=exitCue?exitCue:arrived?'Interagis avec le guide ou le terminal · E':mallNav.length>1?'Suis le trait vert sur le plan · '+goal.name:goal.name+' · utilise les portes ouvertes';if(exitCue)$('waypoint').textContent='Après la sortie : '+target.name;return}
 if(inside?.room.lunarScene){const r=inside.room,exit=nearMuseumExit(r,player),floor=lunarFloorAction(r,player),station=nearbyStation(r,player);localizedElement('district',placeName(inside.b));$('mode').textContent=(r.floor?'Étage 1':'RDC')+' · '+r.title;$('near').textContent=exit?'E · Retour à la passerelle':floor?'E · '+r.portals[0].label:station?'E · '+station.label:'Galerie libre · passage par palier';$('enter').disabled=!exit&&!floor&&!station;$('enter').textContent=exit?gameLocale.t('exitKey'):floor?gameLocale.t('pass'):station?gameLocale.t('observe'):gameLocale.t('interact');$('waypoint').textContent=r.desk;$('talk').disabled=true;return}
 if(inside){localizedElement('district',placeName(inside.b));const hall=displayRoomTitle(inside.room,inside.b),labels=moduleLabels[hall.locale];$('mode').textContent=labels[3]+' · '+labels[inside.room.floor?5:4]+' · '+hall.title;markModule($('mode'),hall.locale);const ready=nearTerminal(inside.room,player),station=nearbyStation(inside.room,player),loot=nearbyTreasure(inside.room,player),portal=loot?null:((gl&&program?innerDoorNear(inside.room,player,!!inside.museum):null)||nearbyRoomPortal(inside.room,player)),exit=nearMuseumExit(inside.room,player),artFrame=(!exit&&!portal&&!loot&&!ready&&!station)?currentArtFrame():null;$('near').textContent=exit?(inside.b.id==='venues'?'E · Sortie porte '+gateLabel(inside.access):ht('exitStreet')):portal?((gl&&program)?(museumDoorStatus(inside.room,portal)?.opening===1?'Franchir · ':'Porte automatique · '):'E · ')+portal.label:loot?'E · '+(loot.kind==='key'?'Énigme':'Coffre'):ready?ht('guideTerminal'):station?'E · '+(localizedStudioStation(station,gameLocale.lang)?.label||station.label)+(localizedStudioStation(station,gameLocale.lang)?' · '+ht(progress.inspected.includes(station.id)?'discovered':'discover'):(progress.inspected.includes(station.id)?' · découvert':' · découvrir')):artFrame?frameText(gameLocale.lang,'cue')+' · '+artFrame.row.title:inMuseum?ht('museumDoors'):ht('markers');$('enter').disabled=screenActive||(!ready&&!station&&!portal&&!loot&&!exit&&!artFrame);$('enter').textContent=exit?gameLocale.t('exitKey'):portal?(gl&&program?(inside.portalAssist?ht('passage'):museumDoorStatus(inside.room,portal)?.opening===1?gameLocale.t('advance'):gameLocale.t('door')):gameLocale.t('pass')):loot?gameLocale.t('interact'):ready?gameLocale.t('guide'):station?gameLocale.t('discover'):artFrame?frameText(gameLocale.lang,'action'):gameLocale.t('interact');localizedElement('waypoint',target&&target.id!==inside.b.id?ht('afterExit',{place:placeName(target)}):hall.title,hall.locale);if((!portal&&!station&&!loot&&(exit?inside.b.id!=='venues':true))||(!portal&&!loot&&!exit&&station&&localizedStudioStation(station,gameLocale.lang)))gameLocale.mark($('near'));else{$('near').lang='fr';$('near').dir='ltr'}return}
 if(flying(flight)){const status=flight.mode==='climb'?'Montée':flight.mode==='landing'?'Atterrissage':'Vol plané';$('mode').textContent=status+' · '+flight.height.toFixed(1)+' m';$('near').textContent='AIGLE R-01 · énergie jeu '+Math.ceil(eagleEnergy)+' % · '+(flight.mode==='landing'?'Dirige-toi vers un espace libre':'Maintiens Battre / Espace · relâche pour planer · H : atterrir');$('enter').disabled=true;$('vehicle').disabled=true;$('talk').disabled=true;return;}
 if(inElectric){$('district').textContent='Couloir aérien · ville';$('mode').textContent=(electricFlight.phase==='climb'?'Décollage':electricFlight.phase==='landing'?'Atterrissage':'Vol électrique')+' · '+electricFlight.height.toFixed(1)+' m · '+Math.round(Math.abs(car.speed)*3.6)+' km/h';$('near').textContent=electricFlight.notice||flightTrialHint(flightTrial)||'Vol fictif · flèches/joystick · Maj : frein · R : atterrir à l’arrêt';$('enter').disabled=true;$('vehicle').disabled=true;$('talk').disabled=true;return;}
 if(lunarRegion(player)){const t=lunarTowerNear(player);$('district').textContent=silverMoon.name;$('mode').textContent='Passerelle piétonne';$('near').textContent=t?'E · Entrer : '+t.name:'Suivre la passerelle et les marches · trois tours';$('enter').disabled=!t;$('enter').textContent=t?gameLocale.t('enter'):gameLocale.t('walk');$('vehicle').disabled=true;$('talk').disabled=true;$('waypoint').textContent=target?target.name+' · '+Math.round(routeLength(route))+' m':'Choisis une tour dans le carnet';return}
 $('vehicle').disabled=false;
 const privateDraft=!pageEmbed&&!driving&&nearDraft(localDraft,player);
 const store=!driving?nearbyShopping(player):null,n=nearest(player),marketAtDoor=n?.building.id==='market'&&!!gl,marketAligned=marketAtDoor&&!driving&&marketEntryAligned(marketEntry,player),autoDoor=n&&n.building.id!=='market'&&!!gl&&!driving,autoAligned=autoDoor&&entranceAligned(n.building,player),autoOpen=autoDoor?(entranceStates.get(gateKey(n.building))||0):0,plot=!pageEmbed&&!driving?freeParcelHere():null,kiosk=!driving?nearbyGardenKiosk(player):null,d=districtAt(player.x,player.z),moon=moonNearby(),physicsHere=!!(gl&&program&&!inside&&!driving&&!flying(flight)&&!recovery&&!isAirborne(jump)&&practiceNear(player)),outdoorArt=!inside&&!driving&&outdoorArtNear(player),secretCartel=!inside&&!driving&&secretPathCartelNear(player),secretHere=!inside&&!driving&&secretPathNear(player),waterBook=!inside&&!driving&&waterMemoryBookNear(player),waterHere=!inside&&waterMemoryNear(player),art=exhibitionSites.find(site=>Math.hypot(site.x-player.x,site.z-player.z)<8),civic=!driving&&civicLandmarkNear(player);$('district').textContent=onPromenade(player,antibesState)?'Terrasses des horizons':onAntibes()?antibesSite.name:secretHere||secretCartel?secretPathSite.name:waterHere?waterMemorySite.name:moon?silverMoon.name:districtName(d.id)||d.name;if(driving)setSurface($('mode'),surface('vehicleSpeed',{speed:Math.round(Math.abs(car.speed)*3.6)}));else localizedElement('mode',gameLocale.t('walk'));setSurface($('near'),driving&&roadCondition.car===0?surface('immobilized'):driving&&!inElectric&&car.obstruction?surface('blocked'):driving&&electricFlight.notice?electricNoticeSurface(gameLocale.lang,electricFlight.notice):driving&&electricAirway(car)?surface('electricReady'):onPromenade(player,antibesState)?surface('pedestrianPromenade',{open:antibesState.promenade.open,total:PROMENADE_SEGMENTS}):onAntibes()?surface('pedestrianTerritory'):physicsHere?originalSurface(practiceBall?practiceChallengeHint(practiceChallenge):practiceHint(practiceBall)):secretCartel?surface('originalDrawing'):secretHere?(secretPathFrontierNear(player)&&secretPathSession.open<SECRET_PATH_SEGMENTS?surface('pathTomorrow'):surface('pathOpen',{open:secretPathSession.open,total:SECRET_PATH_SEGMENTS})):outdoorArt?surface('readLabel',{name:outdoorArt.name}):waterBook?surface('watersBook'):waterHere?surface('waterfront'):privateDraft?surface('privateGallery'):store?surface('enterName',{name:store.name}):marketAtDoor?(!marketAligned?surface('marketFace'):entryAssist?surface('marketPassing'):marketEntryOpen===1?surface('marketEnter'):marketEntryRequested?surface('marketOpening'):surface('marketAuto')):autoDoor?(!autoAligned?surface('doorFace',{name:placeName(n.building)}):entryAssist?surface('doorPassing',{name:placeName(n.building)}):autoOpen===1?surface('doorOpen',{gate:n.building.id==='venues'?' · '+surface('gate'+gateDirection(n.building)).text:''}):surface('doorAuto',{name:placeName(n.building),gate:n.building.id==='venues'?' · '+surface('gate'+gateDirection(n.building)).text:''})):n?surface('enterName',{name:placeName(n.building)}):plot?surface('freePlot',{name:plotById(plot.id)?.name}):kiosk?surface('kiosk',{name:kiosk.name}):moon?surface('moonView'):elapsed<brakeNoticeUntil?surface('yield'):civic?surface('outsideVisit',{name:civic.name}):art?surface('exhibition',{name:art.name}):surface('freeStreet'));$('enter').disabled=physicsHere?false:secretCartel?false:outdoorArt?false:waterBook?false:privateDraft||store?false:marketAtDoor?(!marketAligned||!!entryAssist):autoDoor?(!autoAligned||!!entryAssist):n&&gl&&driving?true:(!n&&!plot&&!kiosk&&!moon)||(driving&&Math.abs(car.speed)>1);setSurface($('enter'),physicsHere?surface('resetObject'):secretCartel?surface('drawingAction'):outdoorArt?surface('labelAction'):waterBook?surface('readAction'):privateDraft?surface('privateWorkshop'):store?{text:gameLocale.t('enter'),lang:gameLocale.lang}:marketAtDoor?(entryAssist?surface('passing'):marketEntryOpen===1?{text:gameLocale.t('enter'),lang:gameLocale.lang}:{text:gameLocale.t('door'),lang:gameLocale.lang}):autoDoor?(entryAssist?surface('passing'):autoOpen===1?{text:gameLocale.t('enter'),lang:gameLocale.lang}:{text:gameLocale.t('door'),lang:gameLocale.lang}):!n&&plot?surface('design'):!n&&kiosk?surface('consult'):!n&&moon?{text:gameLocale.t('observe'),lang:gameLocale.lang}:{text:gameLocale.t('enter'),lang:gameLocale.lang});if(physicsHere&&practiceBall)canvas.dataset.practicePhysics=JSON.stringify({x:practiceBall.x,y:practiceBall.y,z:practiceBall.z,vx:practiceBall.vx,vy:practiceBall.vy,vz:practiceBall.vz,contacts:practiceBall.contacts,bounces:practiceBall.bounces,rimHits:practiceBall.rimHits,travel:practiceBall.travel,challenge:practiceChallenge.done});else delete canvas.dataset.practicePhysics;if(target)setSurface($('waypoint'),route.length>1?surface('routeDistance',{name:placeName(target),distance:Math.round(routeLength(route))}):surface('waypointDistance',{name:placeName(target),distance:Math.round(Math.hypot(player.x-target.door.x,player.z-target.door.z))}));else localizedElement('waypoint',ht('noDestination'));}
function open(b,quizOnly=false){
 const guide=guidanceFor(b);accessibleQuizOpen=quizOnly;opened=b;clear();updatePortalIdentity(b);updatePlaceInformation();$('moduleLink').href=gameLocale.href(guide?.classic||b.path+'/?view=page');$('architectLink').hidden=b.id!=='makers-house'||inside?.b.id!==b.id;$('arcadeLink').hidden=b.id!=='venues'||inside?.b.id!==b.id;$('casinoLink').hidden=$('arcadeLink').hidden;$('arenaLink').hidden=$('arcadeLink').hidden;$('towerJournalOpen').hidden=b.id!=='lia'||!progress.visited.includes('lia');$('towerVaultOpen').hidden=$('towerJournalOpen').hidden;
 $('artEditor').hidden=!!inside||driving||!canPaint(b,player);$('tagText').value=wallArt[b.id]?.text||'';$('tagColor').value=wallArt[b.id]?.color||'violet';$('tagFeedback').textContent='';
 $('visitInterior').hidden=!!inside;$('serviceOpen').hidden=!inside;$('serviceOpen').textContent=pageEmbed?'Utiliser le service de cette page':'Utiliser le terminal dans le lieu';updatePortalModuleText(b,quizOnly);
 renderQuest(b,quizOnly,true);
 $('moduleLink').hidden=quizOnly||!inside;
 if(quizOnly){for(const id of ['serviceOpen','towerJournalOpen','towerVaultOpen','architectLink','arcadeLink','casinoLink','arenaLink'])$(id).hidden=true;$('portalText').textContent=gameLocale.t('quizFree');gameLocale.mark($('portalText'))}
 $('portal').showModal();
}
let questPresentation={id:null,result:null,mission:null};
function renderQuest(b,quizOnly,reset=false){
 const canonical=inside?.room.quest||null,shown=canonical?localizeQuizFromSource(b.id,canonical,gameLocale.lang):null,q=shown?.quiz||canonical,lang=shown?.language||'fr',nt=(k,v)=>narrativeText(gameLocale.lang,k,v);
 if(reset||questPresentation.id!==b.id)questPresentation={id:b.id,result:null,mission:guidedJourney===NARRATIVE_ID?narrativeStatus(progress).next?.id===b.id?narrativeStatus(progress).next:null:null};
 activeQuest=q?b.id:null;$('quest').hidden=!q;$('questAnswers').replaceChildren();$('questFeedback').textContent='';
 const mark=(el,l=lang)=>{el.lang=l;el.dir=l==='ar'?'rtl':'ltr';};
 const clue=$('questClue'),source=$('questSource'),mission=questPresentation.mission?localizeNarrativeMission(questPresentation.mission,gameLocale.lang):null;
 clue.hidden=!q?.clue&&!mission;clue.textContent=[mission?.reason,q?.clue?q.theme+' · '+gameLocale.t('clue')+': '+q.clue:''].filter(Boolean).join(' · ');mark(clue);
 source.hidden=true;source.removeAttribute('href');source.textContent='';
 const revealSource=()=>{if(q?.source){source.href=q.source.href;source.textContent=gameLocale.t('source')+' : '+q.source.label;source.hidden=false;mark(source,gameLocale.lang)}};
 if(!q)return;
 $('questTitle').textContent=mission?nt('mission')+' '+mission.index+'/48 · '+q.title:q.title;$('questQuestion').textContent=q.question;mark($('questTitle'));mark($('questQuestion'));mark($('questFeedback'));
 $('quest').dataset.speechLocale=quizSpeechLocale(lang);
 if(gameLocale.lang!=='fr'&&lang==='fr')clue.textContent+=(clue.textContent?' · ':'')+nt('quizNotice');
 function feedback(){
  if(questPresentation.result==='wrong'){$('questFeedback').textContent=gameLocale.t('quizWrong');mark($('questFeedback'),gameLocale.lang);return;}
  if(progress.solved.includes(b.id)){const next=guidedJourney===NARRATIVE_ID?localizedNarrativeStatus(progress,gameLocale.lang).next:null;
   $('questFeedback').textContent=(questPresentation.result==='correct'?'+100 XP · ':gameLocale.t('quizDone')+' ')+q.explanation+(questPresentation.result==='correct'&&guidedJourney===NARRATIVE_ID?(next?' · '+nt('next',{n:next.index})+' — '+next.title:' · '+nt('completed')):'');revealSource();}
 }
 feedback();
 if(!progress.solved.includes(b.id))q.answers.forEach((text,i)=>{const a=document.createElement('button');a.type='button';a.textContent=text;mark(a);a.onclick=()=>{if(answer(progress,b.id,i)){questPresentation.result='correct';save();if(guidedJourney&&(target?.id===b.id||guidedJourney===NARRATIVE_ID)){target=nextJourneyPlace(guidedJourney);refreshRoute(true);if((!gl||!program)&&target)$('accessiblePlace').value=target.id}updateJournal();feedback();$('questAnswers').replaceChildren();updateHud()}else{questPresentation.result='wrong';feedback()}};$('questAnswers').append(a)})
 if(quizOnly){$('portalText').textContent=gameLocale.t('quizFree');gameLocale.mark($('portalText'))}
}
function openCommercialService(){
 const b=opened;if(!b||inside?.stair||inspection||moduleHost.active||parentPaused)return false;
 if(inside&&inside.b.id===b.id)return launchWorldScreen();
 const target=moduleTarget(buildings,b.id);if(!target)return false;
 if($('portal').open)$('portal').close();
 if(openNativeService(b))return true;
 return moduleHost.open(target);
}
function openGardenKiosk(kiosk){
 const b=buildings.find(b=>b.id===kiosk.service);if(!b)return false;
 if(target?.shop&&target.id===kiosk.shopId){target=null;refreshRoute(true);updateHud()}
 open(b);$('buildingName').textContent=kiosk.name;$('buildingArea').textContent='Commerce culturel';
 $('portalText').textContent='Vitrine culturelle · service xArtists. Aucun achat automatique.';
 updatePlaceInformation();
 $('artEditor').hidden=true;$('visitInterior').hidden=true;$('architectLink').hidden=true;$('arcadeLink').hidden=true;$('casinoLink').hidden=true;$('arenaLink').hidden=true;$('serviceOpen').hidden=false;$('serviceOpen').textContent='Utiliser le commerce';return true;
}
function takeDistrictShuttle(id){
 if(!hubs.includes(id)||!$('talkDialog').open||inside||driving||flying(flight)||isAirborne(jump)||
    recovery||inspection||moduleHost.active||onAntibes()||lunarRegion(player)||electricInFlight(electricFlight))
  return 'Navette disponible à pied en ville.';
 const venue=buildings.find(b=>b.id===id);
 const position=landing(venue,blocked,[car,...streetTraffic.current],streetCitizens(elapsed));
 if(!position)return 'Arrêt occupé. Prenez la prochaine navette.';
 $('talkDialog').close();clear();walkX=walkZ=0;
 Object.assign(player,position);crowdTime=null;
 refreshRoute(true);saveCheckpoint();updateHud();
 showDiscovery(chrome('shuttleArrival',{place:placeName(venue)}),gameLocale.lang);
}
function streetCitizens(time){
 neighborhoodLife??=localCommunity();
 if(time===crowdTime)return crowdPose;
 crowdTime=time;
 const venue=buildings.find(b=>b.id==='venues'),fans=Math.hypot(player.x-venue.door.x,player.z-venue.door.z)<85?stadiumFans(venue,time,blocked):[];
 const locals=neighborhoodResidents(time,player,neighborhoodRenderBudget(qualityMode,renderScale).sample);
 canvas.dataset.populationPermanent=String(PERMANENT_RESIDENTS);canvas.dataset.populationLocal=String(locals.length);
 const people=[...neighborhoodLife.present(streetPopulation(time),time),...gatheringResidents(time,blocked),...museumAudience(museumEntrance,time,blocked),...locals,...fans].map(c=>{
  const hit=recoilingCitizens.get(c.id);
  if(!hit)return c;
  const age=time-hit.at;if(age>1.3){recoilingCitizens.delete(c.id);return c}
  const blend=Math.max(0,Math.min(1,(1.3-age)/.75));
  return {...c,x:c.x+(hit.x-c.x)*blend,z:c.z+(hit.z-c.z)*blend,moving:age<.52,speed:age<.52?.95:c.speed,recoiling:true};
 });
 crowdPose=(crowd??=createStreetCrowd(neighborhoodLife.bond)).sample(time,people,{blocked,vehicles:driving&&(!electricInFlight(electricFlight)||electricFlight.height<ELECTRIC_CROSSING_HEIGHT)?[car]:[],pedestrian:!driving?player:null,
  pedestrianOverlaps:p=>!flying(flight)||flightBodyOverlaps(player,flight.height,p,worldGround)});
 neighborhoodLife.observe(crowdPose,time);
 neighborhoodLife.gestures(crowdPose,time,daylightTime(time).hour);
 return crowdPose;
}
function roadFeedback(kind,loss,at,time){
 const condition=damageCondition(roadCondition[kind],loss);
 roadCondition={...roadCondition,[kind]:condition};
 const label=kind==='car'?'Carrosserie':'Forme';
 roadHit={...at,at:time,severity:Math.max(.15,Math.min(1,loss/32)),label:condition===0?(kind==='car'?'Voiture immobilisée':'Personnage sonné'):'Choc · '+label+' −'+loss};
 if(loss>0&&!document.hidden)ambience?.impact(loss);
}
// One authoritative traffic step; collision and mesh consume the same positions.
function trafficStep(time){
 const mode=resolveTrafficMode(trafficMode,daylightTime(time).hour);
 if(inside){streetTraffic.idle(time,STEP,mode);return}
 return streetTraffic.step(time,STEP,mode,electricInFlight(electricFlight)&&electricFlight.height>=ELECTRIC_CROSSING_HEIGHT?[]:[car,player]);
}
function driveStreet(throttle,steer,brake,time){
 const next=drive(car,throttle*impactSpeedFactor(roadCondition.car),steer,brake||roadCondition.car===0,STEP);
 delete car.obstruction;
 const {before,now}=trafficStep(time);
 let first=null,citizen=null;
 for(const p of streetCitizens(time)){
  const hit=carPersonContact(car,next,p,p);
  if(hit&&(!first||hit.time<first.time)){first=hit;citizen=p}
 }
 // NPC yielding changes the authoritative motion. A contact predicted against
 // a moving NPC is not a collision if its accepted position is now clear.
 // Re-sweep after each hold (including the queue changes it propagates).
 let traffic=firstTrafficContact(car,next,before,now,STEP);
 const yielded=new Set();
 while(traffic&&(!first||traffic.time<first.time)&&!yielded.has(traffic.index)){
  yielded.add(traffic.index);
  streetTraffic.hold(traffic.index,traffic.yieldSeconds);
  traffic=firstTrafficContact(car,next,before,now,STEP);
 }
 if(traffic&&(!first||traffic.time<first.time)){
  const i=traffic.index;
  car.obstruction='traffic';
  const stopped=stopAt(car,next,traffic);
  Object.assign(car,next,moveVehicle(car,stopped.x-car.x,stopped.z-car.z,CAR_RADIUS),{speed:next.speed*traffic.speedFactor,braking:true});
  const loss=impactLoss('car',traffic.relativeSpeed);
  if(loss&&trafficFeedbackReady(time,carHitAt)){
   carHitAt=time;
   roadFeedback('car',loss,{x:before[i].x+traffic.normal.x*NPC_RADIUS,z:before[i].z+traffic.normal.z*NPC_RADIUS},time);
  }
  return;
 }
 if(!first){
  if(!brake&&roadCondition.car>0&&Math.abs(throttle)>.15&&Math.abs(next.speed)<.5&&Math.hypot(next.x-car.x,next.z-car.z)<.0001)car.obstruction='architecture';
  Object.assign(car,next);return;
 }
 car.obstruction='pedestrian';
 const speed=Math.abs(next.speed);
 Object.assign(car,next,stopAt(car,next,first),{speed:0,braking:true});
 if(speed>=2.1&&time-carHitAt>.8){
  carHitAt=time;
  const away=move(citizen,first.normal.x*1.35,first.normal.z*1.35,.55);
  recoilingCitizens.set(citizen.id,{...away,at:time});
  roadFeedback('car',impactLoss('car',speed),citizen,time);
 }
}
function walkPastVehicles(from,to,time){
 const {before,now}=trafficStep(time);
 let first=null;
 for(let i=0;i<now.length;i++){
  const braking=anticipateCrossingBrake(before[i],now[i],from,STEP,{nextPerson:to});
  if(braking){streetTraffic.brake(i,braking.holdSeconds);brakeNoticeUntil=time+1.15}
  const hit=carPersonContact(before[i],now[i],from,to);
  if(!hit)continue;
  const incoming=carPersonContact(before[i],now[i],from,from);
  const speed=Math.hypot(now[i].x-before[i].x,now[i].z-before[i].z)/STEP;
  streetTraffic.hold(i);
  if(!first||hit.time<first.hit.time)first={hit,incoming,speed};
 }
 if(!first)return to;
 const stopped=stopAt(from,to,first.hit);
 if(first.incoming&&time-footHitAt>1.05){
  footHitAt=time;stumbleUntil=time+.62;
  roadFeedback('person',impactLoss('person',first.speed),stopped,time);
  recovery=impactRecovery(time,first.speed);
  if(recovery){clear();return stopped}
  return walkAroundParkedCar(stopped,first.hit.normal.x*1.45,first.hit.normal.z*1.45,car,(x,z)=>blocked(x,z,.65));
 }
 return stopped;
}
function advanceStreet(dx,dz,time){
 const airborne=isAirborne(jump);let next=walkAroundParkedCar(player,dx,dz,car,(x,z)=>blocked(x,z,airborne?2.1:.65));
 // One frame-authoritative crowd pose also feeds actorMesh. A normal
 // jump is not tall enough to pass through a standing resident's torso.
 if(gl&&program)next=avoidCitizenBodies(player,next,streetCitizens(elapsed),(x,z)=>blocked(x,z,airborne?2.1:.65)||parkedCarBlocked(car,x,z));
 let to=walkPastVehicles(player,next,time);
 if(gl&&program&&practiceBall&&(practiceNear(player)||practiceNear(to))){
  const contact=pushPracticeBall(practiceBall,player,to,STEP,physicsPractice.ground+jump.height);
  practiceBall=contact.ball;to=contact.point;
 }
 if(airborne){Object.assign(player,to);return}
 const lunar=gl&&program&&player.z>=122.7?lunarEntryStep(player,to):null;if(lunar&&enterLunarTower(lunar))return;
 const shop=shoppingEntry(player,to);if(shop&&enterShopping(shop))return;
 if(gl&&marketEntry&&Math.abs(player.x-marketEntry.door.x)<3&&Math.abs(player.z-marketEntry.door.z)<4){
  const step=marketEntryStep(marketEntry,player,to,marketEntryOpen);
  Object.assign(player,step.point);
  if(step.enters){const assisted=!!entryAssist;entryAssist=null;marketEntryRequested=false;marketEntryOpen=0;enterInterior(marketEntry,'hall',marketEntryReturn(marketEntry),null,{offset:step.offset,assisted})}
 }else if(gl){
  const b=nearEntrance(cityEntrances,player);
  if(!b){Object.assign(player,to);return}
  const step=entranceStep(b,player,to,entranceStates.get(gateKey(b))||0);
  Object.assign(player,step.point);
  if(step.enters){const assisted=!!entryAssist;entryAssist=null;
   enterInterior(b,'hall',entranceReturn(b),null,{offset:step.offset,assisted});}
 }else Object.assign(player,to);
}
function advanceHallExit(dx,dz){
 if(!gl||!inside||inside.stair||inside.retail&&!inside.room.mallScene||inside.room.zone!=='hall'||isAirborne(jump)||!inside.room.exit||dz<=0||player.z+dz<inside.room.exit.z)return false;
 const to=insideMove(inside.room,player,dx,dz);
 if(!hallExitStep(inside.room,player,to))return false;
 if(inside.room.lunarScene){leaveInterior(false);return true;}
 if(!inside.room.mallScene&&interiorDoorOpening<1){Object.assign(player,{x:to.x,z:Math.min(player.z,inside.room.exit.z-.02)});return true;}
 leaveInterior(!inside.room.mallScene);return true;
}
// Physical editorial association inside the existing bookshop; never award global progress.
function inspectBookshopStation(station){
 if(!bookshopRole(inside?.room))return;
 const result=bookshopSelection(inside.room,player,station,inside.bookshopState||newBookshopState(),(x,z,r)=>insideBlocked(inside.room,x,z,r));
 if(!result)return;
 inside.bookshopState=result.state;const note=bookshopFeedback(result,gameLocale.lang);openInspection(station);
 if(inspection)$('inspectionText').textContent+=' · '+note;
 showDiscovery(note,gameLocale.lang);
}
function enter(){if(electricInFlight(electricFlight)||flying(flight)||recovery||isAirborne(jump)||$('commerceDialog').open||$('mallUnitDialog').open)return;if(inside?.b.id==='recovery-clinic'){leaveInterior();return}if(inspection){closeInspection();return}if($('parcelOfferDialog').open||$('moonInfoDialog').open||$('waterMemoryDialog').open||$('secretPathDialog').open||$('outdoorArtDialog').open||screenActive||parentPaused||moduleHost.active||$('artWallDialog').open||$('vendingDialog').open||$('treasureDialog').open||!$('city-directory').hidden)return;if(inside){if(activePremiumRoom()){interactPremiumBookshop();return;}if(inside.stair)return;if(inside.room.lunarScene){if(nearMuseumExit(inside.room,player)){leaveInterior(false);return}if(changeLunarFloor())return;const station=nearbyStation(inside.room,player);if(station)openInspection(station);return}if(inside.room.mallScene){if(nearMuseumExit(inside.room,player)){leaveInterior();return}const unit=mallNearUnit(inside.room,player);if(unit){openMallUnit(unit);return}if(mallInForum(inside.room,player)){if(nearTerminal(inside.room,player)){open(inside.b);return}const station=nearbyStation(inside.room,player);if(station)openInspection(station);}return}if(nearMuseumExit(inside.room,player)){leaveInterior();return}if(openTreasure())return;if(enterAdjacentRoom())return;if(nearTerminal(inside.room,player)){open(inside.b);return}const station=nearbyStation(inside.room,player);if(station){if(bookshopRole(inside.room)){inspectBookshopStation(station);return;}const found=inspectStation(progress,inside.room,player);if(found)save();const translated=localizedStudioStation(station,gameLocale.lang);if(translated)localizedElement('discoveryMessage',translated.label+' · '+ht(found?'localDiscoveryXP':'alreadyDiscovered'));else $('discoveryMessage').textContent=station.label+(found?' · +5 XP de découverte locale':' · déjà découvert');updateJournal();openInspection(station);return}const artFrame=currentArtFrame();if(artFrame)openArtDialog('enter',artFrame);return}if(gl&&program&&!driving&&player.z>=122.7&&lunarTowerNear(player)){enterLunarTower(lunarTowerNear(player));return}if(gl&&program&&!driving&&practiceNear(player)){const next=resetPracticeBall(blocked,player);if(next){practiceBall=next;practiceChallenge=newPracticeChallenge();showDiscovery('Défi recommencé · vise l’anneau doré')}else showDiscovery('Aucun point libre pour replacer la boule');return}if(!driving&&secretPathCartelNear(player)){openSecretPathDialog();return}const outdoorArt=!driving&&outdoorArtNear(player);if(outdoorArt){openOutdoorArt(outdoorArt);return}if(!pageEmbed&&!driving&&nearDraft(localDraft,player)){openLocalActivity('architecture','enter',localDraft.parcelId);return}const shop=!driving?nearbyShopping(player):null;if(shop&&enterShopping(shop))return;const n=nearest(player);if(n?.building.id==='market'&&gl){if(!driving&&marketEntryAligned(marketEntry,player)){entryAssist={b:marketEntry,until:elapsed+4.5};updateHud()}return}if(n&&gl){if(!driving&&entranceAligned(n.building,player))entryAssist={b:n.building,until:elapsed+4.5};updateHud();return}if(n&&(!driving||Math.abs(car.speed)<=1)){enterInterior(n.building);return}const p=!pageEmbed&&!driving?freeParcelHere():null;if(p){openLocalActivity('architecture','enter',p.id);return}const kiosk=!driving?nearbyGardenKiosk(player):null;if(kiosk){openGardenKiosk(kiosk);return}if(waterMemoryBookNear(player)&&!driving){clear();$('waterMemoryDialog').showModal();return}if(moonNearby()){clear();$('moonInfoDialog').showModal()}}
function vehicle(){if(electricInFlight(electricFlight)||lunarRegion(player)||onAntibes()||flying(flight)||inside||recovery||isAirborne(jump))return;if(driving){if(Math.abs(car.speed)>1)return;const p=[{x:car.x+3,z:car.z},{x:car.x-3,z:car.z},{x:car.x,z:car.z+3},{x:car.x,z:car.z-3}].find(p=>!blocked(p.x,p.z)&&!parkedCarBlocked(car,p.x,p.z));if(!p)return;Object.assign(player,p);driving=false}else if(Math.hypot(player.x-car.x,player.z-car.z)<5.5&&!blockedVehicle(car.x,car.z,CAR_RADIUS)){Object.assign(player,car);driving=true}delete car.obstruction;electricFlight=electricGround();flightTrial=flightTrialIdle();car.speed=0;refreshRoute(true);saveCheckpoint();updateHud()}
function disposeIntroBuffer(){if(intro?.buffer){for(const k of ['p','c','n','mat'])gl.deleteBuffer(intro.buffer[k]);intro.buffer=null}}
function introStep(index){if(!intro)return;disposeIntroBuffer();intro.index=index;intro.start=null;intro.room=null;const scene=introScenes[index];$('introTitle').textContent=scene.title;$('introCopy').textContent=scene.copy;$('introCount').textContent=(index+1)+' / '+introScenes.length;$('introPrev').disabled=index===0;$('introNext').textContent=index===introScenes.length-1?'Terminer':'Suivant';}
function finishIntro(){if(!intro)return;disposeIntroBuffer();intro=null;introCamera=null;delete canvas.dataset.introScene;document.documentElement.classList.remove('intro-active');$('introStrip').hidden=true;$('introOpen').focus();last=0;updateHud();}
function startIntro(){if(intro||inside||!gl||!program||pageEmbed||gameplayPaused()||driving||flying(flight)||recovery||isAirborne(jump))return;keys.clear();joystick.reset();intro={index:0,start:null,room:null,buffer:null};document.documentElement.classList.add('intro-active');$('introStrip').hidden=false;introStep(0);$('introSkip').focus();}
function renderIntro(now){
 if(!intro)return;
 const sceneElapsed=(now-(intro.start??=now))/1000;
 if(!reducedFX&&sceneElapsed>=INTRO_SECONDS){if(intro.index===introScenes.length-1){finishIntro();return}introStep(intro.index+1)}
 const scene=introScenes[intro.index],b=buildings.find(b=>b.id===scene.place);if(!b){finishIntro();return}
 const original={player:{...player},inside,interiorBuffer,overview,wideView,lookElevation,elapsed};
 try{
  if(!scene.exterior&&!intro.room){intro.room=roomFor(b,'hall');intro.buffer=upload(interiorGeometry(intro.room,b),gl.STATIC_DRAW)}
  inside=scene.exterior?null:{b,room:intro.room,retail:true,stair:null,doors:Object.create(null)};
  interiorBuffer=intro.buffer;overview=false;wideView=false;lookElevation=null;elapsed=original.elapsed+intro.index*INTRO_SECONDS+Math.min(INTRO_SECONDS,(now-(intro.start??now))/1000);
  introCamera=introPose(scene,b,intro.room,reducedFX?.5:Math.min(1,(now-(intro.start??now))/1000/INTRO_SECONDS),canvas.clientWidth/Math.max(1,canvas.clientHeight));Object.assign(player,introCamera.player);
  render();canvas.dataset.introScene=scene.id;
 }finally{Object.assign(player,original.player);inside=original.inside;interiorBuffer=original.interiorBuffer;overview=original.overview;wideView=original.wideView;lookElevation=original.lookElevation;elapsed=original.elapsed;introCamera=null}
}
$('introOpen').onclick=startIntro;$('introSkip').onclick=finishIntro;$('introPrev').onclick=()=>intro&&introStep(introIndex(intro.index,-1));$('introNext').onclick=()=>{if(!intro)return;if(intro.index===introScenes.length-1)finishIntro();else introStep(introIndex(intro.index,1))};
const music=createOriginalMusic({onChange:updateMusicControls});
function updateMusicControls(state){
 const box=$('original-music'),select=$('musicTrack'),play=$('musicPlay');if(!box)return;
 box.hidden=!state.scope;if(!state.scope)box.open=false;
 setSurface($('musicSummary'),surface(state.scope==='radio'?'radio':'music'));
 setSurface(play,surface(state.wanted?'musicPause':'musicPlay'));play.disabled=!state.loaded||!state.tracks.some(t=>!t.unavailable);
 const options=gameLocale.lang+'|'+state.tracks.map(t=>t.id+':'+t.unavailable).join('|');
 if(select.dataset.options!==options){select.replaceChildren();for(const t of state.tracks){const o=document.createElement('option');o.value=t.id;o.textContent=t.unavailable?surface('musicMissing',{title:t.title}).text:t.title;o.disabled=t.unavailable;select.append(o)}select.dataset.options=options}
 if(state.selected)select.value=state.selected;
 select.disabled=!state.enabled||!state.tracks.some(t=>!t.unavailable);
 $('musicPrev').disabled=$('musicNext').disabled=select.disabled||state.tracks.filter(t=>!t.unavailable).length<2;
 const title=state.tracks.find(t=>t.id===state.selected)?.title;
 setSurface($('musicStatus'),state.loading?surface('musicLoading'):state.error?originalSurface(state.error):!state.enabled?surface('musicCount',{count:state.tracks.length}):surface(state.playing?'musicPlaying':'musicPaused',{title:title||surface('musicChoose').text}));
 $('musicVolume').value=String(Math.round(state.volume*100));
}
function syncMusic(){music.context(pageEmbed?null:originalMusicVenue({driving,buildingId:inside?.b.id,retail:!!inside?.retail}),document.hidden||!!intro||!!film||parentPaused||moduleHost.active||screenActive)}

// Opt-in film renderer. Reuses the real world and room meshes, but never
// enters a service, writes progression, teleports player or renders a wallet.
function finishFilm(reason='finished'){
 if(!film)return;
 film.scoreAbort?.abort();film.score?.dispose();
 if(gl){film.orb?.dispose();for(const b of [...film.rooms.values(),film.streetBuffer].filter(Boolean))for(const k of ['p','c','n','mat'])gl.deleteBuffer(b[k]);}
 film=null;document.documentElement.classList.remove('film-active');$('filmVeil').style.removeProperty('opacity');$('filmArt').style.removeProperty('opacity');
 canvas.dataset.filmState=reason;delete canvas.dataset.filmPhase;delete canvas.dataset.filmTime;delete canvas.dataset.filmActorDrawn;delete canvas.dataset.filmAudio;delete canvas.dataset.filmTrafficDrawn;delete canvas.dataset.filmTrafficHero;
 ($('filmOpen').hidden?$('introOpen'):$('filmOpen')).focus();last=0;updateHud();
}
function startFilm(at=null,wantsScore=false){
 if(film||intro||inside||!gl||!program||!genesisRenderer||pageEmbed||gameplayPaused()||driving||flying(flight)||recovery||isAirborne(jump))return false;
 const trading=buildings.find(b=>b.id==='trading'),museum=buildings.find(b=>b.id==='museum');
 let orb;
 try{
  orb=createCinematicOrbRenderer(gl);
  const tradingRoom=roomFor(trading,'hall'),museumRoom=roomFor(museum,'hall'),target=[trading.door.x,1.35,trading.door.z+7];
  orb.setEdges(cinematicCodeEdges(world.arrays.p.subarray(0,world.count*3),target));
  genesisRenderer.prepare(37);keys.clear();joystick.reset();cameraPointers.clear();ambience?.silence();
  film={trading,museum,tradingRoom,museumRoom,orb,rooms:new Map(),streetTraffic:createFilmTraffic(),streetBuffer:null,clock:null,readySince:null,started:performance.now(),at:Number.isFinite(at)?Math.min(HEIST_CINEMATIC_DURATION,Math.max(0,at)):null,artDrawn:false};
  document.documentElement.classList.add('film-active');canvas.dataset.filmState='preparing';canvas.dataset.filmAudio='silent';
  // This flag is passed only by the explicit HUD Start click, never by URL.
  if(wantsScore&&film.at===null){
   const active=film,controller=new AbortController();active.scoreAbort=controller;active.scorePending=true;canvas.dataset.filmAudio='verifying';
   void openHeistScore({signal:controller.signal}).then(score=>{
    if(film!==active){score?.dispose();return}
    active.scorePending=false;active.score=score;canvas.dataset.filmAudio=score?'ready':'silent';
   });
  }
  return true;
 }catch(error){orb?.dispose();canvas.dataset.filmState='unavailable';console.warn('Film indisponible',error?.message);return false}
}
function filmInterior(place){
 if(film.rooms.has(place))return film.rooms.get(place);
 const b=film[place],r=film[place+'Room'],m=interiorGeometry(r,b);
 const finish=roomFinish(b.group);addInteriorCeiling(m,r,b);addRoomEnclosure(m,r,materialColor(finish.wall.map(v=>v*1.16+.045),'plaster'),materialColor(finish.trim,'metal'),materialColor);addHeistSetProp(m,materialColor,place);
 const buffer=upload(m,gl.STATIC_DRAW);film.rooms.set(place,buffer);return buffer;
}
function drawFilmArt(opacity){
 const art=$('filmArt');art.style.opacity=String(opacity);
 if(opacity<=0)return;const original=genesisOriginal(37);if(!original)return;
 if(film.artDrawn&&art.width===canvas.width&&art.height===canvas.height)return;
 art.width=canvas.width;art.height=canvas.height;const ctx=art.getContext('2d'),k=Math.min(art.width*.80/original.width,art.height*.91/original.height),w=original.width*k,h=original.height*k;
 ctx.fillStyle='#0c101b';ctx.fillRect(0,0,art.width,art.height);ctx.drawImage(original,(art.width-w)/2,(art.height-h)/2,w,h);film.artDrawn=true;
}
function renderFilm(now){
 if(gl&&program){gl.useProgram(program);gl.uniform1i(locations.uniforms.solarShadowMap,1);gl.uniform1f(locations.uniforms.solarShadowReady,0);}
 if(!film)return;if(!gl||!program||!genesisRenderer){finishFilm('unavailable');return}
 if(!genesisRenderer.ready(37)){
  if(now-film.started>25000){finishFilm('unavailable');return}
  resizeScene();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.025,.034,.06,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return;
 }
 if(document.hidden){film.clock=heistFilmClock(film.clock,now,true);if(film.score?.audio&&!film.score.audio.paused){film.score.audio.pause();film.scoreResume=true}return}
 if(film.scorePending&&now-film.started<8000){resizeScene();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.025,.034,.06,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return}
 if(film.scorePending){film.scoreAbort?.abort();film.scorePending=false;canvas.dataset.filmAudio='silent'}
 film.clock=heistFilmClock(film.clock,now,false);
 const t=film.at??film.clock.elapsed,p=heistCinematicPose(t,{...film,aspect:canvas.clientWidth/Math.max(1,canvas.clientHeight),reducedMotion:reducedFX});
 if(!p){finishFilm('unavailable');return}
 const captureKey=film.at===null?null:[t,canvas.clientWidth,canvas.clientHeight,renderScale,qualityMode,reducedFX].join(':');
 if(captureKey&&captureKey===film.lastCaptureKey)return;
 if(film.score&&film.at===null){
  const audio=film.score.audio;
  if(!film.scoreStarted||film.scoreResume){film.scoreStarted=true;film.scoreResume=false;try{audio.currentTime=t}catch{}void audio.play().then(()=>{if(film?.score?.audio===audio)canvas.dataset.filmAudio=audio.muted?'muted':'playing'}).catch(()=>{if(film?.score?.audio===audio)canvas.dataset.filmAudio='blocked'})}
  else if(!audio.paused&&Math.abs(audio.currentTime-t)>.40){try{audio.currentTime=t}catch{}}
 }
 resizeScene();gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
 const indoor=p.space==='hall',b=film[p.place],r=film[p.place+'Room'],sky=indoor?[.13,.12,.15]:[.27,.33,.43],sun=solarLighting(indoor?12:17.2,indoor),d=indoor?1:.82,v=camera(p.eye,p.center),projection=perspective(canvas.width/canvas.height,p.fov);
 gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1f(locations.uniforms.daylight,d);gl.uniform3fv(locations.uniforms.sky,sky);gl.uniform3fv(locations.uniforms.sunDir,sun.direction);gl.uniform3fv(locations.uniforms.sunTint,sun.tint);gl.uniform3fv(locations.uniforms.eyePos,p.eye);gl.uniform3fv(locations.uniforms.mood,indoor?(museumPremiumHall(r,b)?[1.04,1.03,1.00]:districtLight(b.group)):[1,1,1]);gl.uniform1f(locations.uniforms.interior,indoor?1:0);gl.uniform1f(locations.uniforms.detailLevel,qualityMode==='performance'?0:1);gl.uniform1f(locations.uniforms.waterMemoryNight,0);gl.uniform4fv(locations.uniforms.skyWeather,new Float32Array(4));gl.uniform4fv(locations.uniforms.vegetationWind,new Float32Array(4));gl.uniform1f(locations.uniforms.shadowGroundY,0);gl.uniform1f(locations.uniforms.interiorContactReady,0);gl.uniform4fv(locations.uniforms['shadowCasters[0]'],indoor&&museumPremiumHall(r,b)&&qualityMode!=='performance'?shadowCasters([],r,p.actor):new Float32Array(32));gl.uniform4fv(locations.uniforms['reflectorBounds[0]'],new Float32Array(24));gl.uniform4fv(locations.uniforms['reflectorFacades[0]'],new Float32Array(24));gl.uniform4fv(locations.uniforms['trafficLights[0]'],new Float32Array(16));
 gl.uniform4fv(locations.uniforms['architecturalLights[0]'],indoor?packArchitecturalLights(r,p.actor,undefined,roomLightBuffer,{ceiling:true}):emptyArchitecturalLights);
 museumStone?.bind(locations.uniforms.limestoneMap,locations.uniforms.limestoneReady);streetAshlar?.bind(locations.uniforms.streetAshlarMap,locations.uniforms.streetAshlarReady);surfacePack?.bind(locations.uniforms.surfacePack,locations.uniforms.surfacePackReady,qualityMode!=='performance');const filmHdr=hdrEnvironment?.bind(locations.uniforms.hdrEnvironment,locations.uniforms.hdrEnvironmentReady,{daylight:d,sunDir:sun.direction,sunTint:sun.tint,sky},!indoor&&qualityMode!=='performance','film')||false;canvas.dataset.hdrEnvironment=filmHdr?'rgbm-procedural':'analytic';starSky?.bind(locations.uniforms.starSkyMap,locations.uniforms.starSkyReady,locations.uniforms.starSkyBasis,indoor?12:17.2,false);gl.uniform1f(locations.uniforms.starSkyReady,0);canvas.dataset.starSky='film-disabled';canvas.dataset.starSkyCount='0';gl.uniform1f(locations.uniforms.canalReflectionPass,0);gl.uniform1f(locations.uniforms.canalReflectionReady,0);gl.uniform1i(locations.uniforms.canalReflectionMap,4);canalReflection?.disable();canvas.dataset.canalReflection='analytic';gl.uniformMatrix4fv(locations.uniforms.v,false,v);gl.uniformMatrix4fv(locations.uniforms.proj,false,projection);
 // Actual moving traffic uses an isolated scene timeline and the current
 // production body meshes. No gameplay car, clock, contact, or ownership writes.
 const filmCars=indoor?[]:film.streetTraffic(t,p.eye,p.actor);
 const focus={x:p.eye[0],z:p.eye[2]},quality=qualityMode!=='performance';
 if(!indoor){
  const lights=packVehicleLighting(buildings,filmCars,focus,quality);
  gl.uniform4fv(locations.uniforms['reflectorBounds[0]'],lights.bounds);gl.uniform4fv(locations.uniforms['reflectorFacades[0]'],lights.facades);gl.uniform4fv(locations.uniforms['trafficLights[0]'],lights.traffic);
  gl.uniform4fv(locations.uniforms.vegetationWind,streetWind(t,reducedFX,streetWindUniform));
 }
 if(indoor)drawMesh(filmInterior(p.place));else drawStaticWorld(v,projection);
 let filmHero=0;
 if(!indoor&&filmCars.length){
  const near=heroVehicleTargets(null,filmCars,focus,quality&&renderScale>=.9),m=mesh();
  for(const c of filmCars){const hero=near.has(c);if(hero)filmHero++;
   (hero?vehicleHeroMesh:vehicleMesh)(m,c,c.color,{detail:quality&&Math.hypot(c.x-focus.x,c.z-focus.z)<22,utility:c.id%3===1,braking:c.braking,signal:c.signal,blink:Math.floor(t*2.5)%2===0});
  }
  if(!film.streetBuffer)film.streetBuffer=upload(m,gl.DYNAMIC_DRAW);else update(film.streetBuffer,m,gl.DYNAMIC_DRAW);
  drawMesh(film.streetBuffer);
 }
 canvas.dataset.filmTrafficDrawn=String(filmCars.length);canvas.dataset.filmTrafficHero=String(filmHero);
 let drawn=0;if(p.actor.reveal>0)drawn=genesisRenderer.draw([{...p.actor,lod:qualityMode==='performance'?'far':'near'}],{v,p:projection,sun,eye:p.eye,sky,daylight:d});
 if(p.orb)film.orb.draw(p.orb,{v,proj:projection});
 $('filmVeil').style.opacity=String(p.veil);drawFilmArt(p.art);
 film.lastCaptureKey=captureKey;canvas.dataset.filmState='playing';canvas.dataset.filmPhase=p.phase;canvas.dataset.filmTime=t.toFixed(3);canvas.dataset.filmActorDrawn=String(drawn);lc.clearRect(0,0,overlay.width,overlay.height);
 if(film.at===null&&t>=HEIST_CINEMATIC_DURATION)finishFilm();
}
function toggleFilmSound(){
 if(!film?.score)return;const audio=film.score.audio;
 if(canvas.dataset.filmAudio==='blocked'){try{audio.currentTime=film.clock?.elapsed||0}catch{}audio.muted=false;void audio.play().then(()=>{if(film?.score?.audio===audio)canvas.dataset.filmAudio='playing'}).catch(()=>{});return}
 audio.muted=!audio.muted;canvas.dataset.filmAudio=audio.muted?'muted':'playing';
}
// Experimental preview stays silent until a new soundtrack and visual direction are approved.
$('filmOpen').onclick=()=>startFilm(null,false);
let filmTap=-Infinity;canvas.addEventListener('pointerup',e=>{if(!film||e.pointerType!=='touch')return;const now=performance.now();if(now-filmTap<350){filmTap=-Infinity;finishFilm('cancelled')}else{filmTap=now;toggleFilmSound()}});
function frame(now){
 syncMusic();
 if(film){try{renderFilm(now)}catch(error){console.warn('Film indisponible',error?.message);finishFilm('unavailable')}last=now;requestAnimationFrame(frame);return;}
 if(intro){if(!document.hidden){try{renderIntro(now)}catch(error){console.warn('Visite guidée indisponible',error?.message);finishIntro()}}else intro.start=now;last=now;requestAnimationFrame(frame);return;}
 const clock=advanceClock(last,now,carry);last=now;cameraDt=clock.dt;
 // Check real approach even while the artwork modal is open. The preload
 // radius is outside the physical path, so ordinary walking requests
 // preparation before reaching the connector; no collision is bypassed.
 if(gl&&program&&!inside&&!antibesState&&!antibesLoading&&!antibesFailed)initAntibes();
 const paused=gameplayPaused();mobileControls.tick(paused);
 if(ambience&&now-audioAt>200){audioAt=now;ambience.update({player,inside:!!inside,room:inside&&!inside.stair?inside.room:null,paused:paused||document.hidden,landmarks:luxuryLandmarks,hour:daylightTime(elapsed).hour,yaw})}
 if(paused){carry=0;releaseControlInput()}else{
  carry=clock.carry;elapsed+=clock.steps*STEP;tickMuseumDoors(clock.steps*STEP);
  if(!inside&&gl){marketEntryRequested=!driving&&!flying(flight)&&!recovery&&!isAirborne(jump)&&marketEntryAligned(marketEntry,player);marketEntryOpen=marketEntryOpening(marketEntryOpen,clock.steps*STEP,marketEntryRequested,reducedFX);
   const active=!driving&&!flying(flight)&&!recovery&&!isAirborne(jump)?approachEntrance(cityEntrances,player):null;
   for(const b of cityEntrances){if(b.id==='market')continue;const before=entranceStates.get(gateKey(b))||0;if(!before&&active!==b)continue;const after=entranceOpening(b,before,clock.steps*STEP,active===b,reducedFX);if(after!==before){entranceStates.set(gateKey(b),after);entranceDirty=true;}}
  }
  if(inside&&!inside.stair&&!inside.retail&&inside.room.zone==='hall'&&inside.room.exit){
   const e=inside.room.exit,near=Math.abs(player.x-e.x)<=1.05&&Math.abs(player.z-e.z)<3.15;
   interiorDoorOpening=inside.b.id==='market'?marketEntryOpening(interiorDoorOpening,clock.steps*STEP,near,reducedFX):entranceOpening(inside.b,interiorDoorOpening,clock.steps*STEP,near,reducedFX);
  }
  const has=(...k)=>k.some(v=>keys.has(v));
  const shifting=keys.has('shift')||brakePointers.size>0;
  const keyboardX=Number(has('arrowright','d'))-Number(has('arrowleft','q','a'));
  const keyboardZ=Number(has('arrowdown','s'))-Number(has('arrowup','z','w'));
  const keyboardMoving=keyboardX!==0||keyboardZ!==0;
  const x=keyboardMoving?keyboardX:joystick.x,z=keyboardMoving?keyboardZ:joystick.z;
  if(entryAssist&&(inside||x||z||driving||flying(flight)||recovery||isAirborne(jump)||elapsed>entryAssist.until||!(entryAssist.b.id==='market'?marketEntryAligned(entryAssist.b,player):entranceAligned(entryAssist.b,player))))entryAssist=null;
  if(inside?.portalAssist&&(inside.stair||x||z||isAirborne(jump)||elapsed>inside.portalAssist.until))inside.portalAssist=null;
  for(let i=0;i<clock.steps;i++){
   const time=elapsed-(clock.steps-1-i)*STEP;
   ({jump,buffer:jumpBuffer}=stepControlledJump(jump,jumpBuffer,keys.has(' ')||jumpHoldPointers.size>0,STEP,jumpCeiling(),!overview&&roadCondition.person>0&&(inside||time>=stumbleUntil)));
   if(gl&&program){
    const active=!inside&&!driving&&!flying(flight)&&!recovery&&practiceNear(player);
    practiceBall=stepPracticeBall(practiceBall,STEP,{blocked,player:active?{x:player.x,z:player.z,footY:physicsPractice.ground+jump.height}:null});
    const result=advancePracticeChallenge(practiceChallenge,practiceBall,active);
    if(result.done>practiceChallenge.done)showDiscovery(result.done===3?'Défi réussi · 3/3 · Observe l’inertie et les frottements':'Cible '+result.done+'/3 · prochaine cible dorée');
    practiceChallenge=result;
   }
   if(!flying(flight))eagleEnergy=controlledEagleReserve(eagleEnergy,STEP,flight);flight=forceRestFlight(flight,eagleEnergy);
   if(flying(flight)){
    playerLocomotion=null;trafficStep(time);const origin={x:player.x,z:player.z},velocity=eagleHorizontalVelocity(walkX,walkZ,x,z,yaw,flight,STEP);walkX=velocity.x;walkZ=velocity.z;
    const next=moveFlight(player,walkX*STEP,walkZ*STEP,flightBlocked),people=streetCitizens(elapsed);
    // The same real resident pose protects low takeoff/landing. Once the
    // player's feet clear a resident's body, flying overhead is allowed.
    Object.assign(player,avoidCitizenBodies(player,next,flightContactCitizens(player,next,flight.height,people,worldGround),flightBlocked));
    const accepted=acceptedEagleVelocity(velocity,origin,player,STEP);walkX=accepted.x;walkZ=accepted.z;
    if(Math.hypot(walkX,walkZ)>.04)heading=approachAngle(heading,Math.atan2(walkX,-walkZ),8,STEP);
    const floor=residentLandingFloor(player,people,worldGround),flap=keys.has(' ')||eagleFlapPointers.size>0;
    flight=stepControlledFlight(flight,STEP,{flap,moving:Math.hypot(walkX,walkZ)>.2,canLand:!flightBlocked(player.x,player.z)&&floor===0,residentFloor:floor,side:x,forward:-z,reserve:eagleEnergy});
    if(flying(flight))eagleEnergy=controlledEagleReserve(eagleEnergy,STEP,flight);else{walkX=walkZ=0;eagleFlapPointers.clear();keys.delete(' ');}continue;
   }
   if(recovery){playerLocomotion=null;trafficStep(time);if(hospitalDue(recovery,time))wakeAtHospital();continue}
   if(inside)trafficStep(time); // advance phase only; no street contact or sampling indoors
   if(driving&&!inside){playerLocomotion=null;
    if(electricInFlight(electricFlight)){
     const {before,now}=trafficStep(time);
     if(electricFlight.height<ELECTRIC_CROSSING_HEIGHT)for(let k=0;k<before.length;k++){if(Math.min(Math.hypot(before[k].x-car.x,before[k].z-car.z),Math.hypot(now[k].x-car.x,now[k].z-car.z))<5.8)streetTraffic.hold(k,.5);}
     const priorFlight=electricFlight,priorCar={...car};
     const next=stepElectricFlight(electricFlight,car,STEP,{throttle:-z,steer:x,brake:shifting||keys.has(' '),clear:electricAirway,landingClear:electricLandingClear});
     const priorTrial=flightTrial;flightTrial=advanceFlightTrial(flightTrial,priorCar,next.car,priorFlight,next.state,STEP);
     electricFlight=next.state;Object.assign(car,next.car);Object.assign(player,{x:car.x,z:car.z});
     if(!electricInFlight(electricFlight)){electricLaunch=null;if(flightTrialActive(priorTrial)&&!flightTrialActive(flightTrial)&&flightTrialHint(flightTrial))showDiscovery(flightTrialHint(flightTrial));saveCheckpoint();refreshRoute(true);}
    }else{if(flightTrial.phase==='ready'&&!flightTrialCanRemainReady(car,electricFlight,electricAirway))flightTrial=flightTrialIdle();driveStreet(-z,x,shifting||keys.has(' '),time);if(Math.abs(car.speed)>.8&&electricFlight.notice)electricFlight=electricGround();Object.assign(player,{x:car.x,z:car.z});}
    heading=car.heading;walkX=walkZ=0}
   else{const origin={x:player.x,z:player.z,facing:avatarFacing(heading)},scope=footScope();
    const l=Math.max(1,Math.hypot(x,z)),speed=inside?.stair?HUMAN_STAIR_SPEED:inside||roadCondition.person>0?(shifting?HUMAN_RUN_SPEED:inside?HUMAN_INDOOR_SPEED:HUMAN_WALK_SPEED)*(inside||time>=stumbleUntil?1:.24):0,angle=inside&&wideView?Math.max(-.75,Math.min(.75,yaw)):yaw;
    let tx=(x*Math.cos(angle)+z*Math.sin(angle))/l*speed,tz=(-x*Math.sin(angle)+z*Math.cos(angle))/l*speed;
    if(inside?.portalAssist){const f=innerDoorFrame(inside.room,inside.portalAssist.portal,!!inside.museum),dx=f.x-player.x,dz=f.z-player.z,n=Math.hypot(dx,dz)||1;tx=dx/n*HUMAN_ASSIST_SPEED;tz=dz/n*HUMAN_ASSIST_SPEED;}
    if(entryAssist){yaw=approachAngle(yaw,gateYaw(entryAssist.b),8,STEP);const aim=entranceAssistPoint(entryAssist.b),dx=aim.x-player.x,dz=aim.z-player.z,n=Math.hypot(dx,dz)||1;tx=dx/n*HUMAN_ASSIST_SPEED;tz=dz/n*HUMAN_ASSIST_SPEED;}
    const velocity=pedestrianVelocity(walkX,walkZ,tx,tz,STEP,isAirborne(jump));walkX=velocity.x;walkZ=velocity.z;
    let dx=walkX*STEP,dz=walkZ*STEP;
    if(gl&&program&&inside&&!inside.stair){const target=avoidCitizenBodies(player,{x:player.x+dx,z:player.z+dz},interiorResidents(),(x,z)=>insideBlocked(inside.room,x,z));dx=target.x-player.x;dz=target.z-player.z;}
    if(Math.hypot(walkX,walkZ)>HUMAN_MOTION_EPS||inside&&Math.hypot(dx,dz)>1e-6){if(Math.hypot(walkX,walkZ)>HUMAN_MOTION_EPS)heading=pedestrianTurn(heading,Math.atan2(walkX,-walkZ),STEP);if(inside?.stair)advanceStair(dx,dz);else if(inside&&advanceHallExit(dx,dz)){}else if(inside?.doors&&gl&&program&&!inside.retail)advanceMuseumRoom(dx,dz);else if(inside?.b.id==='recovery-clinic')Object.assign(player,{x:Math.max(-1.5,Math.min(1.5,player.x+dx)),z:Math.max(-2.2,Math.min(3.55,player.z+dz))});else if(inside)Object.assign(player,insideMove(inside.room,player,dx,dz));else advanceStreet(dx,dz,time)}else if(!inside)advanceStreet(0,0,time);
    // Remove phantom held-input momentum on a collision. A change of room,
    // a stair rebase is not a measured level walking displacement. Air steering
    // uses accepted horizontal movement too, so no phantom wall momentum.
    if(scope===footScope()&&!inside?.stair&&!recovery){
     const accepted=acceptedPedestrianVelocity(walkX,walkZ,origin,player,STEP);walkX=accepted.x;walkZ=accepted.z;
    }
    // Foot state is updated from *accepted* position; never the requested velocity.
    if(inside?.stair||recovery||isAirborne(jump))playerLocomotion=null;
    else{if(!playerLocomotion)playerLocomotion=createHumanLocomotion(origin,scope);
     const previousFeet=playerLocomotion;
     playerLocomotion=stepHumanLocomotion(previousFeet,{x:player.x,z:player.z,facing:avatarFacing(heading)},STEP,footScope());
     if(ambience&&!document.hidden){const contact=acceptedFootfall(previousFeet,playerLocomotion);if(contact)ambience.footstep(contact,!!inside)}}
   }
  }
  refreshRoute();if(elapsed-lastSave>3){lastSave=elapsed;saveCheckpoint()}
 }
 if(!document.hidden&&!moduleHost.active&&!parentPaused&&(!$('talkDialog').open||(conversationScene&&(conversationDirty||conversationVoice.active&&now-conversationRenderAt>=85)))&&$('city-directory').hidden){
  if(!paused&&clock.frameMs>0){qualitySampleFrames++;qualitySampleMs+=clock.frameMs;meanMs=meanMs*.95+clock.frameMs*.05;qualityElapsed+=clock.frameMs/1000;const urgent=emergencyAutoScale(renderScale,clock.frameMs,qualityMode);if(urgent<renderScale){renderScale=urgent;qualityElapsed=2}if(qualityElapsed>=2){qualityElapsed=0;renderScale=nextScale(renderScale,meanMs,qualityMode);qualityFps=qualitySampleFrames>=3?1000*qualitySampleFrames/qualitySampleMs:null;qualitySampleFrames=0;qualitySampleMs=0}}
  tickActivityInspection(now);render();if(conversationScene){conversationDirty=false;conversationRenderAt=now;}if(now-hudAt>=100){hudAt=now;minimap();updateHud()}
 }requestAnimationFrame(frame)
}
window.addEventListener('keydown',e=>{if(film){if(e.key==='Escape'){e.preventDefault();finishFilm('cancelled')}else if(!e.repeat&&e.key.toLowerCase()==='m'){e.preventDefault();toggleFilmSound()}else if(film.at!==null&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();film.at=Math.max(0,Math.min(HEIST_CINEMATIC_DURATION,film.at+(e.key==='ArrowRight'?10:-10)))}return;}if(intro){if(e.key==='Escape'){e.preventDefault();finishIntro()}else if(e.key==='ArrowRight'){e.preventDefault();$('introNext').click()}else if(e.key==='ArrowLeft'){e.preventDefault();$('introPrev').click()}return;}if($('mallUnitDialog').open||$('artWallDialog').open||$('vendingDialog').open||$('waterMemoryDialog').open||$('secretPathDialog').open||$('outdoorArtDialog').open)return;if(inspection){if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&['Escape','e','E'].includes(e.key)){e.preventDefault();closeInspection()}return}if(!$('city-directory').hidden){
 if(e.key==='Escape'||(e.key.toLowerCase()==='m'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))){e.preventDefault();setDrawer(false)}
 else if(e.key==='Tab')trapNotebookFocus(e);
 return
}if(e.key==='Escape'&&activePremiumRoom()&&!gameplayPaused()){e.preventDefault();leaveInterior(false);return;}if(e.key==='Escape'){const tool=document.querySelector('.play-dock > details[open]');if(tool){e.preventDefault();tool.open=false;tool.querySelector('summary').focus();return}}if(e.ctrlKey||e.altKey||e.metaKey||gameplayPaused()||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='m'&&!e.repeat){e.preventDefault();setDrawer(true,'map');return}if(k===' '&&!driving&&!/BUTTON|A|SUMMARY/.test(e.target.tagName)){e.preventDefault();keys.add(k);if(!e.repeat)requestJump();return}if(dir[k]||k==='shift'||(driving&&k===' '&&!/BUTTON|A/.test(e.target.tagName))){e.preventDefault();keys.add(k)}else if(k==='r'&&!e.repeat){e.preventDefault();toggleElectricFlight()}else if(k==='h'&&!e.repeat&&!/BUTTON|A|SUMMARY/.test(e.target.tagName)){e.preventDefault();requestEagle()}else if(k==='e'&&!e.repeat){e.preventDefault();enter()}else if(k==='f'&&!e.repeat){e.preventDefault();vehicle()}else if(k==='g'&&!e.repeat){e.preventDefault();talkToCitizen()}else if(k==='pageup'||k==='pagedown'||k==='home'){e.preventDefault();if(k==='home')resetLook();else changeLook(k==='pageup'?.35:-.35)}else if(k==='c'&&!e.repeat&&(inside||outdoorEyeControlAvailable())){e.preventDefault();toggleEyeView()}else if(k==='v'&&!e.repeat){e.preventDefault();toggleCameraView()}else if(k==='+'||k==='='||k==='-'){e.preventDefault();changeZoom(k==='-'?1:-1)}});
const moduleHost=createModuleHost({
 localizeTarget:gameLocale.target,
 dialog:$('serviceDialog'),frame:$('serviceFrame'),title:$('serviceTitle'),status:$('serviceStatus'),classic:$('serviceClassic'),close:$('serviceClose'),
 onPause:()=>{clear();saveCheckpoint()},
 onResume:target=>{
  clear();last=0;
  if(target?.id==='city-architecture')syncLocalDraft();
  if(target?.restore){
   if(target.restore.place)open(target.restore.place);
   else if(target.restore.drawer!==false)setDrawer(true);
   // The module host has already cleared its active state. Reflect the full
   // authoritative pause state synchronously before restoring native focus;
   // a different open modal/drawer still keeps the gameplay surface inert.
   mobileControls.syncInputState();$(target.restore.trigger)?.focus();return;
  }
  mobileControls.syncInputState();(target?.compact&&!$('galleryWorkshop').hidden?$('galleryWorkshop'):$('enter')).focus();
 }
});
function openCityCommerce(action,trigger,row=null){
 if(moduleHost.active||screenActive||inspection||opened||parentPaused||inside?.stair||driving&&action!=='wallet'||flying(flight)||recovery)return false;
 const drawer=!$('city-directory').hidden,fromMarket=inside?.b.id==='market',fromArt=$('artWallDialog').open&&(artWallFrames(inside?.room).length>0||(drawer&&artTrigger==='cityMarket'));
 // Equipment has no NFT mapping: only the general verified shelf may be
 // browsed from this dialog, never a local item-specific listing or quote.
 const fromEquipment=wardrobeDialog.open&&trigger==='equipmentBrowse'&&action==='buy'&&row===null;
 if(action!=='wallet'&&!fromMarket&&!fromArt&&!fromEquipment)return false;
 const restoreTrigger=fromEquipment?wardrobeTrigger:trigger;
 const destination=cityCommerceTarget(buildings,action,row);
 if(!destination)return false;
 if(pageEmbed){window.open(gameLocale.href(destination.classic),'_blank','noopener');return true}
 if($('commerceDialog').open)$('commerceDialog').close();
 if($('artWallDialog').open)$('artWallDialog').close();
 if(fromEquipment){wardrobeReturnFocus=false;wardrobeDialog.close();}
 if(drawer)setDrawer(false);
 return moduleHost.open({...destination,restore:{trigger:restoreTrigger,drawer}});
}
$('cityWallet').onclick=()=>{if(!openCityCommerce('wallet','cityWallet'))setChromeText($('cityWalletStatus'),gameLocale.lang,'walletWait')};
$('cityCommerce').onclick=()=>{if(inside?.b.id!=='market'||inside.stair||gameplayPaused())return;clear();$('commerceDialog').showModal();$('cityBuy').focus()};
$('cityBuy').onclick=()=>openCityCommerce('buy','cityCommerce');
$('citySell').onclick=()=>openCityCommerce('sell','cityCommerce');
$('commerceWallet').onclick=()=>openCityCommerce('wallet','cityCommerce');
$('marketItemsOpen').onclick=()=>{if(!$('commerceDialog').open)return;$('commerceDialog').close();openWardrobe('cityCommerce')};
$('commerceClose').onclick=()=>$('commerceDialog').close();
$('commerceDialog').addEventListener('close',()=>{clear();last=0;if(!moduleHost.active&&!wardrobeDialog.open)$('cityCommerce').focus({preventScroll:true})});
function openCityFeature(kind,trigger){
 if(screenActive||inspection||moduleHost.active||parentPaused||$('treasureDialog').open)return false;
 const entry=kind==='journal'?{id:'xorus-journal',title:'xOrus DAILY — Journal',path:'./journal/index.html'}:kind==='vault'?{id:'xvault',title:'xVault — Mission fictive',path:'./vault/index.html'}:null;
 if(!entry||!progress.visited.includes('lia'))return false;
 const place=$('portal').open?opened:null;
 if(place)$('portal').close();
 if(!$('city-directory').hidden)setDrawer(false);
 const url=new URL(entry.path,location.href).href;
 return moduleHost.open({id:entry.id,title:entry.title,classic:url,immersive:url,localReader:true,restore:{trigger,place}});
}
function openLocalActivity(kind,trigger,parcel=null){
 if(electricInFlight(electricFlight)||screenActive||inspection||moduleHost.active||parentPaused||$('treasureDialog').open)return false;
 const activity=localActivityTarget(kind,progress.visited,parcel);if(!activity)return false;
 const place=$('portal').open?opened:null,drawer=!$('city-directory').hidden;
 if(place)$('portal').close();
 if(drawer)setDrawer(false);
 return moduleHost.open({...activity,restore:{trigger,place,drawer}});
}
$('heritageAtlasOpen').onclick=()=>{
 const status=$('heritageAtlasStatus');if($('city-directory').hidden||pageEmbed||electricInFlight(electricFlight)||driving||flying(flight)||recovery||isAirborne(jump)||inside?.stair||screenActive||inspection||moduleHost.active||parentPaused||opened){status.textContent=ht('heritageWait');gameLocale.mark(status);return;}
 const url=new URL('./heritage/world-atlas/index.html',location.href);if(url.origin!==location.origin)return;status.textContent='';setDrawer(false);
 if(!moduleHost.open({id:'heritage-atlas',title:ht('worldMap'),classic:url.href,immersive:url.href,localReader:true,compact:true,restore:{trigger:'heritageAtlasOpen',drawer:true}}))setDrawer(true,'map');
};
$('notebookArchitecture').onclick=()=>openLocalActivity('architecture','notebookArchitecture');
$('notebookOfferPlanner').onclick=()=>openLocalActivity('offerPlanner','notebookOfferPlanner');
$('notebookPlayCasino').onclick=()=>openLocalActivity('casino','notebookPlayCasino');
$('casinoLink').onclick=()=>openLocalActivity('casino','casinoLink');
$('notebookPlayArena').onclick=()=>openLocalActivity('arena','notebookPlayArena');
$('arenaLink').onclick=()=>openLocalActivity('arena','arenaLink');
$('stadiumAction').onclick=()=>openLocalActivity('arena','stadiumAction');
$('notebookPlayArcade').onclick=()=>openLocalActivity('arcade','notebookPlayArcade');
$('architectLink').onclick=()=>openLocalActivity('architecture','architectLink');
$('arcadeLink').onclick=()=>openLocalActivity('arcade','arcadeLink');
$('dailyJournalOpen').onclick=()=>openCityFeature('journal','dailyJournalOpen');
$('towerJournalOpen').onclick=()=>openCityFeature('journal','towerJournalOpen');
$('dailyVaultOpen').onclick=()=>openCityFeature('vault','dailyVaultOpen');
$('towerVaultOpen').onclick=()=>openCityFeature('vault','towerVaultOpen');
const joystick=attachJoystick($('moveJoystick'),()=>!!gl&&!!program&&!gameplayPaused());
try{selectedOutfit=normalizeAvatarOutfit(localStorage.getItem(avatarOutfitKey))}catch{}
const wardrobeDialog=$('wardrobeDialog'),outfitChoices=[...wardrobeDialog.querySelectorAll('input[name="avatar-outfit"]')];
let wardrobeTrigger='wardrobeOpen',wardrobeReturnFocus=true;
const compassStop=()=>compassDestination(buildings,progress.visited,inside?.returnPos||player,inside?.b.id);
const equipmentReady=()=>!flying(flight)&&!driving&&!recovery&&!inside?.stair;
let inventoryTreasureSnapshot=null;
const equipmentView=mountVisualInventory($('equipmentCards'),{catalogue:equipmentCatalogue,
 onEagle:()=>{
  if(!wardrobeDialog.open||!equipmentReady())return;
  setLocalEagle(!eagleEquipped);syncEquipment();
  $('equipmentStatus').textContent=inventoryCopy(gameLocale.lang)[eagleEquipped?'eagleOn':'eagleOff'];
 },
 onCompass:()=>{
  if(!wardrobeDialog.open||!equipmentReady())return;
  const stop=compassStop();if(!stop)return;
  wardrobeReturnFocus=false;wardrobeDialog.close();
  if(!gl||!program)setDrawer(true);
  routeToPlace(stop);
  if(gl&&program)$('menuToggle').focus({preventScroll:true});
 }
});
function syncEquipment(){
 const ready=equipmentReady(),stop=compassStop();
 const lang=inventoryLanguage(gameLocale.lang);
 equipmentView.update({equipped:eagleEquipped,canEquip:ready,canCompass:ready,compassName:stop?localizedBuildingName(stop,lang):'',lang,treasure:inventoryTreasureSnapshot,places:buildings.map(b=>({id:b.id,name:localizedBuildingName(b,lang)}))});
 $('equipmentBrowse').disabled=!ready;
 $('equipmentStatus').textContent=inventoryCopy(lang)[ready?'ready':'notReady'];
 canvas.dataset.eagleEquipped=String(eagleEquipped);
}
function syncWardrobe(){
 for(const control of outfitChoices)control.checked=control.value===selectedOutfit;
 canvas.dataset.avatarOutfit=selectedOutfit;syncEquipment();
}
syncWardrobe();
function openWardrobe(trigger='wardrobeOpen'){
 if(gameplayPaused())return false;
 wardrobeTrigger=trigger;wardrobeReturnFocus=true;clear();syncWardrobe();wardrobeDialog.showModal();
 const eagle=equipmentView.eagleControl;eagle.disabled?outfitChoices.find(control=>control.checked)?.focus():eagle.focus();
 return true;
}
$('wardrobeOpen').onclick=()=>openWardrobe();
$('equipmentBrowse').onclick=()=>{if(wardrobeDialog.open&&equipmentReady())openCityCommerce('buy','equipmentBrowse')};
wardrobeDialog.addEventListener('change',event=>{
 if(!outfitChoices.includes(event.target)||!event.target.checked)return;
 selectedOutfit=normalizeAvatarOutfit(event.target.value);
 try{localStorage.setItem(avatarOutfitKey,selectedOutfit)}catch{}
 syncWardrobe();
});
$('wardrobeClose').onclick=()=>wardrobeDialog.close();
wardrobeDialog.addEventListener('close',()=>{clear();last=0;if(wardrobeReturnFocus&&!moduleHost.active)$(wardrobeTrigger).focus({preventScroll:true})});

$('galleryWorkshop').onclick=openGalleryWorkshop;$('serviceOpen').onclick=openCommercialService;$('screenActivate').onclick=launchWorldScreen;$('screenClose').onclick=closeWorldScreen;$('screenExpand').onclick=()=>{if(!screenActive)return;screenExpanded=!screenExpanded;$('worldScreen').classList.toggle('expanded',screenExpanded);$('screenExpand').textContent=screenExpanded?'Replacer sur le terminal':'Agrandir le service'};
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();last=0;if(document.hidden)ambience?.silence();syncMusic()});
window.addEventListener('pagehide',()=>{music.stop();ambience?.silence();ambientPreference.suspend()});
const brakeButton=$('brake');
brakeButton.addEventListener('pointerdown',event=>{
 if(event.button!==0||gameplayPaused())return;
 event.preventDefault();
 brakeButton.setPointerCapture(event.pointerId);
 brakePointers.add(event.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 brakeButton.addEventListener(type,event=>brakePointers.delete(event.pointerId));
}
function openWaveObservation(fromTour=false){
 if(inside?.b.id!=='museum'||inspection||opened||screenActive||parentPaused||moduleHost.active)return;
 if(fromTour)setDrawer(false);
 inspection={wave:true,fromTour};clear();
 $('inspectionTitle').textContent=waveMission.title;
 $('inspectionText').textContent='Observe la vague, puis regarde ce qui se cache derrière elle.';
 $('inspectionObjectNote').hidden=true;$('observationExhibit').hidden=false;
 const img=$('observationImage');
 if(!img.hasAttribute('src'))img.src=new URL('./art/hokusai-jp1847.webp',location.href).href;
 $('observationQuestion').textContent=waveMission.question;
 const choices=$('observationChoices'),feedback=$('observationFeedback');
 choices.replaceChildren();choices.hidden=waveCompleted;
 feedback.textContent=waveCompleted?'Mission terminée. '+waveMission.explanation:'';
 for(const [index,label] of waveMission.choices.entries()){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>{
   const result=answerWave(index,waveCompleted);
   if(!result.earned){feedback.textContent=waveMission.hint;return}
   waveCompleted=true;try{localStorage.setItem(waveMission.storageKey,'1')}catch{}
   feedback.textContent='Mission réussie ! '+waveMission.explanation;
   $('inspectionClose').focus({preventScroll:true});choices.hidden=true;directory();
  };choices.append(button);
 }
 $('inspectionZoomStatus').parentElement.hidden=true;
 $('inspectionPanel').hidden=false;document.querySelector('.controls').inert=true;document.querySelector('.panel').inert=true;
 $('enter').disabled=true;$('worldScreen').hidden=true;$('inspectionClose').focus({preventScroll:true});
}
function updateLabInspectionControls(){
 const state=inspection?.labState,controls=$('labObjectControls');controls.hidden=!state||!gl||!program;
 if(!state)return;
 const reading=labObjectReading(state);
 $('labObjectStatus').textContent='Relief '+reading.angle+'° · '+reading.name+' · '+reading.hint;
}
function manipulateLabInspection(action){
 if(!inspection?.labState||inspection.id!==LAB_RELIEFOSCOPE_STATION||inside?.room.id!=='lab'||inside.room.zone!=='wing'||!gl||!program)return;
 const object=inside.room.objects[2];if(object?.kind!==LAB_RELIEFOSCOPE)return;
 const next=moveLabObject(inspection.labState,action),m=mesh();
 if(!appendLabReliefoscope(m,object,next))return;
 const buffer=upload(m,gl.STATIC_DRAW),previous=inspectionBuffer;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.p.length;i++){const j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i])}
 inspection.labState=next;inspectionBuffer=buffer;inspectionBounds={lo,hi};
 if(previous)for(const k of ['p','c','n','mat'])gl.deleteBuffer(previous[k]);
 updateLabInspectionControls();
}
function updateEagleMaquetteControls(){
 const state=inspection?.maquetteState,controls=$('eagleMaquetteControls');controls.hidden=!state;
 if(!state)return;
 const info=eagleMaquetteReading(state);
 $('eagleMaquetteExplode').disabled=!gl||!program;$('eagleMaquetteTurn').disabled=!gl||!program;
 $('eagleMaquetteExplode').setAttribute('aria-pressed',String(info.expanded));
 $('eagleMaquetteExplode').textContent=info.expanded?'Vue assemblée':'Vue éclatée';
 $('eagleMaquetteStatus').textContent=info.view+' · '+info.angle+'°';
 $('eagleMaquettePartLabel').textContent=info.name+' · '+info.family;
 $('eagleMaquetteConcept').textContent=info.concept;
}
function manipulateEagleMaquette(action){
 if(!inspection?.maquetteState||inspection.id!==EAGLE_MAQUETTE_STATION||inside?.room.id!=='lab'||inside.room.zone!=='upper')return;
 const object=inside.room.objects[1];if(object?.kind!==EAGLE_MAQUETTE)return;
 const next=moveEagleMaquette(inspection.maquetteState,action);
 if(!gl||!program){if(action==='part'){inspection.maquetteState=next;updateEagleMaquetteControls()}return;}
 const m=mesh();if(!appendEagleMaquette(m,object,next))return;
 const buffer=upload(m,gl.STATIC_DRAW),previous=inspectionBuffer,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.p.length;i++){const j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i])}
 inspection.maquetteState=next;inspectionBuffer=buffer;inspectionBounds={lo,hi};
 if(previous)for(const k of ['p','c','n','mat'])gl.deleteBuffer(previous[k]);
 updateEagleMaquetteControls();
}
// Use the existing isolated inspection buffer; animate only the tiny selected
// furniture, at most 12 mesh updates/sec, not the room or the world.
function activityInspectionMesh(value){
 if(!inspection||!inside)return null;
 const index=Number(inspection.id.split(':').at(-1)),o=inside.room.objects[index],m=mesh();
 if(!o)return null;
 appendRoomObject(m,o,index,inside.b.color,roomFinish(inside.b.group).light,inside.room,inside.b,inspection.labState,inspection.maquetteState,value);
 return m;
}
function activityMeshBounds(m,bounds={lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}){
 for(let i=0;i<m.p.length;i++){const j=i%3;bounds.lo[j]=Math.min(bounds.lo[j],m.p[i]);bounds.hi[j]=Math.max(bounds.hi[j],m.p[i])}
 return bounds;
}
let activityInspectionButton=null,inspectionRouteButton=null;
function inspectionNextPlace(){
 if(!inspection||!inside||!guidedJourney||guidedJourney!==activeJourney||!progress.solved.includes(inside.b.id))return null;
 const journey=allLearningRoutes.find(j=>j.id===guidedJourney);
 if(!journey?.stops.includes(inside.b.id))return null;
 const next=nextJourneyPlace(guidedJourney);return next?.id!==inside.b.id?next:null;
}
function refreshInspectionRoute(){
 const next=inspectionNextPlace();
 if(next&&!inspectionRouteButton){
  const button=document.createElement('button');button.type='button';button.id='inspectionNextMission';
  $('inspectionClose').before(button);button.onclick=()=>{
   if(!inspectionNextPlace())return;closeInspection(false);routeToJourney();if(gl&&program)$('enter').focus({preventScroll:true});
  };inspectionRouteButton=button;
 }
 if(inspectionRouteButton){inspectionRouteButton.hidden=!next;if(next){inspectionRouteButton.textContent=narrativeText(gameLocale.lang,'followNext')+' · '+placeName(next);gameLocale.mark(inspectionRouteButton);}}
}
function refreshActivityInspection(){
 refreshInspectionRoute();
 if(!activityInspectionButton&&inspection?.activity){
  const button=document.createElement('button');button.type='button';button.id='activityInspectionToggle';
  $('inspectionClose').before(button);button.onclick=()=>{
   const state=inspection?.activity;if(!state||!gl||!inspectionBuffer)return;
   state.from=state.value;state.target=1-state.target;state.started=performance.now();state.last=-Infinity;
   refreshActivityInspection();
   if(reducedFX)tickActivityInspection(state.started);
  };activityInspectionButton=button;
 }
 if(!activityInspectionButton)return;
 const state=inspection?.activity;
 activityInspectionButton.hidden=!state;activityInspectionButton.disabled=!state||!gl||!program;
 if(state){activityInspectionButton.textContent=activityFurnitureControl(state.kind)[state.target?1:0];activityInspectionButton.setAttribute('aria-pressed',String(!!state.target));}
}
function tickActivityInspection(now){
 const state=inspection?.activity;
 if(!state||state.value===state.target||!gl||!inspectionBuffer)return;
 const done=reducedFX||now-state.started>=420;
 if(!done&&now-state.last<83)return;
 const value=activityFurnitureMotion(state.from,state.target,now-state.started,reducedFX),m=activityInspectionMesh(value);
 if(!m?.activityKind)return;
 update(inspectionBuffer,m,gl.DYNAMIC_DRAW);state.value=value;state.last=now;
}
function openInspection(station){
 if(isWaveStation(station?.id)){openWaveObservation();return}
 if(!inside||screenActive||opened||parentPaused||moduleHost.active||inspection)return;
 const subject=inspectionSubject(inside.room,station);
 if(!subject)return;
 inspection=subject;if(subject.kind==='lab-reliefoscope'&&subject.id===LAB_RELIEFOSCOPE_STATION)inspection.labState=labObjectState();if(subject.kind==='lab-eagle-maquette'&&subject.id===EAGLE_MAQUETTE_STATION)inspection.maquetteState=eagleMaquetteState();inspectionZoom=1;clear();
 if(gl&&program){const m=activityInspectionMesh(0);inspectionBounds=activityMeshBounds(m);
  if(m.activityKind){inspection.activity={kind:m.activityKind,value:0,from:0,target:0,started:0,last:0};activityMeshBounds(activityInspectionMesh(1),inspectionBounds);}
  inspectionBuffer=upload(m,m.activityKind?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)}
 refreshActivityInspection();
 if(subject.kind.startsWith('bookshop-')){localizedElement('inspectionTitle',subject.label,'fr');localizedElement('inspectionText',inspectionDescription(subject.kind,gameLocale.lang),gameLocale.lang);}
 else{const translated=localizedStudioStation(station,gameLocale.lang);localizedElement('inspectionTitle',translated?.label||subject.label,translated?gameLocale.lang:'fr');localizedElement('inspectionText',translated?.note||inspectionDescription(subject.kind),translated?gameLocale.lang:'fr');}if(inspection.labState)updateLabInspectionControls();if(inspection.maquetteState)updateEagleMaquetteControls();
 $('inspectionZoomStatus').textContent='100 %';$('inspectionZoomIn').disabled=!gl;$('inspectionZoomOut').disabled=!gl;
 $('inspectionPanel').hidden=false;document.querySelector('.controls').inert=true;document.querySelector('.panel').inert=true;
 $('enter').disabled=true;$('worldScreen').hidden=true;$('inspectionClose').focus();
}
function closeInspection(focus=true){
 if(!inspection)return;const fromTour=inspection.fromTour;if(gl&&inspectionBuffer)for(const k of ['p','c','n','mat'])gl.deleteBuffer(inspectionBuffer[k]);inspectionBuffer=null;inspectionBounds=null;inspection=null;inspectionZoom=1;refreshActivityInspection();$('inspectionPanel').hidden=true;
 document.querySelector('.controls').inert=false;document.querySelector('.panel').inert=false;
 $('observationExhibit').hidden=true;$('labObjectControls').hidden=true;$('eagleMaquetteControls').hidden=true;$('inspectionObjectNote').hidden=false;$('inspectionZoomStatus').parentElement.hidden=false;
 clear();last=0;updateHud();
 if(focus){if(fromTour){setDrawer(true);$('accessibleObservation').focus()}else{mobileControls.syncInputState();$('enter').focus()}}
}
function adjustInspectionZoom(step){
 if(!inspection||inspection.wave||!gl)return;inspectionZoom=Math.max(.7,Math.min(1.6,Math.round((inspectionZoom+step)*100)/100));
 $('inspectionZoomStatus').textContent=Math.round(inspectionZoom*100)+' %';$('inspectionZoomIn').disabled=inspectionZoom>=1.6;$('inspectionZoomOut').disabled=inspectionZoom<=.7;
}
$('eagleMaquetteTurn').onclick=()=>manipulateEagleMaquette('turn');$('eagleMaquetteExplode').onclick=()=>manipulateEagleMaquette('explode');$('eagleMaquettePart').onclick=()=>manipulateEagleMaquette('part');
$('labObjectTurn').onclick=()=>manipulateLabInspection('turn');$('labObjectLight').onclick=()=>manipulateLabInspection('light');
$('inspectionClose').onclick=()=>closeInspection();$('inspectionZoomIn').onclick=()=>adjustInspectionZoom(.15);$('inspectionZoomOut').onclick=()=>adjustInspectionZoom(-.15);
function outdoorEyeControlAvailable(){return !inside&&!driving&&!flying(flight)&&!electricInFlight(electricFlight)&&!recovery;}
function updateCameraControls(){
 $('cameraView').setAttribute('aria-pressed',String(wideView));$('cameraView').disabled=!!inside?.stair;
 const eye=$('eyeView'),outdoor=outdoorEyeControlAvailable(),chosen=inside?interiorEye:outdoor&&!wideView&&!overview&&streetEye,auto=(!!inside||outdoor)&&!chosen&&!wideView&&!overview&&canvas.dataset.cameraMode==='eyes';
 eye.hidden=(!inside&&!outdoor)||!gl||!program;eye.setAttribute('aria-pressed',String(chosen));eye.dataset.auto=String(auto);
 const behind=outdoor&&chosen?streetBehindLabels(gameLocale.lang):null;
 setSurface(eye.querySelector('.camera-eye-label'),behind?{lang:behind.lang,text:behind.key}:surface(chosen?'cameraFollowKey':auto?'cameraAutoKey':'cameraEyesKey'));
 setSurface(eye.querySelector('.camera-eye-touch'),behind?{lang:behind.lang,text:behind.short}:surface(chosen?'cameraFollowShort':auto?'cameraAutoShort':'cameraEyesShort'));
 setSurface(eye,behind?{lang:behind.lang,text:behind.aria}:surface(chosen?'cameraToFollow':auto?'cameraKeepEyes':'cameraToEyes'),'aria-label');
 eye.title=eye.getAttribute('aria-label');
 $('skyLook').disabled=!!inspection||screenActive;
 const looking=lookElevation!==null&&lookElevation>.2&&!overview;
 $('skyLook').setAttribute('aria-pressed',String(looking));gameLocale.mark($('skyLook'));$('skyLook').textContent=looking?(inside?ht('back'):ht('horizon')):inside?ht('ceiling'):ht('sky');
 const authored=outdoor&&canvas.dataset.cameraStreetFraming==='authored';const cameraLabel=surface(overview?'cameraAerial':wideView?'cameraWide':chosen&&!authored?'cameraEyes':auto?'cameraAuto':'cameraFollow');setSurface($('cameraStatus'),{lang:cameraLabel.lang,text:cameraLabel.text+' · '+Math.round(100/zoom)+' %'});if(!activePremiumRoom())setSurface(canvas,{lang:cameraLabel.lang,text:cameraLabel.text+' · '+quickGuideLabels(gameLocale.lang,window.matchMedia('(pointer:coarse)').matches).controls},'aria-label');
 $('zoomIn').disabled=zoom<=.60001;$('zoomOut').disabled=zoom>=1.79999;
}
function resetLook(){lookElevation=null;updateCameraControls()}
function changeLook(delta){if(inside)wideView=false;if(overview){overview=false;$('overview').setAttribute('aria-pressed','false')}const current=lookElevation??(Number(canvas.dataset.cameraElevation)||0)*Math.PI/180;lookElevation=Math.max(-1.30,Math.min(SKY_ELEVATION,current+delta));updateCameraControls()}
function toggleSky(){if(!cameraInputAllowed())return;if(inside)wideView=false;if(lookElevation!==null&&lookElevation>.2&&!overview){resetLook();return}overview=false;$('overview').setAttribute('aria-pressed','false');lookElevation=inside?Math.PI*.31:SKY_ELEVATION;updateCameraControls()}
$('skyLook').onclick=toggleSky;
// A secondary touch must launch immediately, while the other finger keeps the joystick held.
// Compatibility click remains available for mouse, keyboard and assistive controls.
let lastTouchJump=-Infinity;
$('jumpAction').addEventListener('pointerdown',e=>{if($('jumpAction').disabled||e.button!==0)return;e.preventDefault();lastTouchJump=performance.now();if(flying(flight)){eagleFlapPointers.add(e.pointerId);}else jumpHoldPointers.add(e.pointerId);$('jumpAction').setPointerCapture(e.pointerId);requestJump()});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('jumpAction').addEventListener(type,e=>{if(eagleFlapPointers.delete(e.pointerId)||jumpHoldPointers.delete(e.pointerId))lastTouchJump=performance.now();});
$('jumpAction').onclick=e=>{if((e.pointerType==='touch'||e.detail>0)&&performance.now()-lastTouchJump<750)return;requestJump()};
$('eagleAction').onclick=()=>requestEagle();$('electricFlightAction').onclick=toggleElectricFlight;$('flightTrialAction').onclick=()=>{if(gameplayPaused())return;flightTrial=flightTrialActive(flightTrial)?flightTrialIdle():startFlightTrial(car,electricFlight,electricAirway);if(flightTrial.phase==='ready')showDiscovery(flightTrialHint(flightTrial));updateHud()};
function changeZoom(steps){zoom=zoomDistance(zoom,steps);updateCameraControls()}
function toggleEyeView(){if(inside?.room?.retailShopId==='book-hall'&&activePremiumRoom())return;if((!inside&&!outdoorEyeControlAvailable())||!cameraInputAllowed())return;if(inside)interiorEye=!interiorEye;else{streetEye=wideView||overview?true:!streetEye;streetWalkDistance=null;}wideView=false;overview=false;lookElevation=(inside?interiorEye:streetEye)?0:null;$('overview').setAttribute('aria-pressed','false');for(const panel of document.querySelectorAll('.play-dock > details[open]'))panel.open=false;updateCameraControls();}
function toggleCameraView(){if((inside?.room?.retailShopId==='book-hall'&&activePremiumRoom())||inside?.stair)return;lookElevation=null;if(inside)interiorEye=false;wideView=!wideView;if(overview){overview=false;$('overview').setAttribute('aria-pressed','false')}updateCameraControls()}
function cameraInputAllowed(){return !!gl&&!!program&&!gameplayPaused()}
canvas.addEventListener('pointerdown',e=>{if(!cameraInputAllowed()||e.button!==0||cameraPointers.size>=2)return;cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{
 if(!cameraInputAllowed()||!cameraPointers.has(e.pointerId))return;
 const prev=cameraPointers.get(e.pointerId),other=[...cameraPointers].find(([id])=>id!==e.pointerId)?.[1];
 cameraPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(other){const a=Math.hypot(prev.x-other.x,prev.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(a>6&&b>6)changeZoom(Math.log(a/b)/.16)}
 else {yaw-=(e.clientX-prev.x)*.008;if(!overview&&e.clientY!==prev.y){if(inside)wideView=false;const current=lookElevation??(Number(canvas.dataset.cameraElevation)||0)*Math.PI/180;lookElevation=dragElevation(current,e.clientY-prev.y,canvas.clientHeight);updateCameraControls()}}
});
for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>cameraPointers.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{if(inspection&&gl&&!e.ctrlKey&&e.deltaY){e.preventDefault();adjustInspectionZoom(-Math.sign(e.deltaY)*.15);return}if(!cameraInputAllowed()||e.ctrlKey||!e.deltaY)return;e.preventDefault();changeZoom(Math.sign(e.deltaY))},{passive:false});
$('zoomIn').onclick=()=>changeZoom(-1);$('zoomOut').onclick=()=>changeZoom(1);$('cameraView').onclick=toggleCameraView;$('eyeView').onclick=toggleEyeView;updateCameraControls();
qualityMode=graphicsPreference();
$('qualityMode').value=qualityMode;
renderScale=nextScale(renderScale,meanMs,qualityMode);
$('qualityMode').onchange=()=>{qualityMode=graphicsPreference($('qualityMode').value);renderScale=nextScale(renderScale,meanMs,qualityMode);qualityFps=null;qualitySampleFrames=0;qualitySampleMs=0;qualityElapsed=0};
const skyModeKey='culture-city-sky-mode-v1';
try{skyMode=normalizeSkyMode(localStorage.getItem(skyModeKey))}catch{}
$('skyMode').value=skyMode;
$('skyMode').onchange=()=>{
 skyMode=normalizeSkyMode($('skyMode').value);
 try{localStorage.setItem(skyModeKey,skyMode)}catch{}
};
const trafficModeKey='culture-city-traffic-mode-v1';
streetTraffic=createStreetTraffic();
try{trafficMode=normalizeTrafficMode(localStorage.getItem(trafficModeKey))}catch{}
$('trafficMode').value=trafficMode;
$('trafficMode').onchange=()=>{
 trafficMode=normalizeTrafficMode($('trafficMode').value);
 try{localStorage.setItem(trafficModeKey,trafficMode)}catch{}
};

function trapNotebookFocus(event){
 const controls=Array.from($('city-directory').querySelectorAll('button,a[href],input,select,summary,[tabindex]')).filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
 if(!controls.length)return;
 const first=controls[0],last=controls.at(-1),active=document.activeElement;
 if(!controls.includes(active)||event.shiftKey&&active===first||!event.shiftKey&&active===last){
  event.preventDefault();(event.shiftKey?last:first).focus({preventScroll:true});
 }
}
function setDrawer(open,view=null){
 if(open)cityAtlas?.hide();
 if(open&&view&&Object.hasOwn(navigationViews,view))selectNavigationView(view,false);
 const panel=$('city-directory');clear();last=0;
 panel.hidden=!open;$('city-play').inert=open;if(!open)missionJournal?.collapse();
 $('menuToggle').setAttribute('aria-expanded',String(open));
 if(open){$('cityWalletStatus').textContent='';directory();for(const details of document.querySelectorAll('.play-dock > details[open]'))details.open=false;panel.scrollTop=0;$('menuClose').focus({preventScroll:true});minimap();if(gl&&program)render()}
 else $('menuToggle').focus({preventScroll:true});
}
window.addEventListener('resize',()=>{if(!$('city-directory').hidden&&gl&&program)render()});
async function openDetailedAtlas(fromNotebook=false){
 if(inspection||screenActive||film||intro||moduleHost.active)return;
 if(fromNotebook&&!$('city-directory').hidden)setDrawer(false);
 try{
  if(!cityAtlas){
   cityAtlasModule=await import('./city-atlas.mjs');
   if(cityAtlas)return;
   cityAtlas=cityAtlasModule.mountCityAtlas({panel:$('cityAtlasPanel'),trigger:$('cityAtlasOpen'),close:$('cityAtlasClose'),canvas:$('cityAtlasCanvas'),place:$('cityAtlasPlace'),resident:$('cityAtlasResident'),follow:$('cityAtlasFollow'),people:$('cityAtlasPeople'),zoomIn:$('cityAtlasZoomIn'),zoomOut:$('cityAtlasZoomOut'),recenter:$('cityAtlasReset'),panButtons:[...$('cityAtlasPanel').querySelectorAll('[data-pan-x]')],routeButton:$('cityAtlasRoute'),summary:$('cityAtlasSummary'),status:$('cityAtlasStatus'),detail:$('cityAtlasDetail'),legend:$('cityAtlasLegend'),onRoute:b=>{const canal=canalRouteTarget(b?.id);if(canal)guideCanal(canal.id);else if(shopRouteTarget(b?.id)===b)guideShop(b,null);else routeToPlace(b)},onClose:()=>minimap()});
  }
  if(cityAtlas){$('cityAtlasOpen').click();updateDetailedAtlas(true)}
 }catch{$('renderStatus').textContent='Carte détaillée indisponible · utilise le carnet'}
}
$('cityAtlasOpen').onclick=()=>void openDetailedAtlas();
$('cityAtlasNotebook').onclick=()=>void openDetailedAtlas(true);

for(const details of document.querySelectorAll('.play-dock > details')){
 details.addEventListener('toggle',()=>{if(details.open)clear()});
}
$('menuToggle').setAttribute('aria-keyshortcuts','M');$('menuToggle').onclick=()=>{if(!inspection&&!screenActive&&!opened&&!$('treasureDialog').open&&!moduleHost.active)setDrawer($('city-directory').hidden,!!gl&&!!program&&!pageEmbed&&!$('city-play').classList.contains('expanded-native-actions')?'map':null)};$('menuClose').onclick=()=>setDrawer(false);
$('fullscreenToggle').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();else if(pageEmbed&&inside)window.open('/game/?place='+encodeURIComponent(inside.b.id),'_blank','noopener');else $('renderStatus').textContent='Mode fenêtre immersive · plein écran système indisponible'}catch{$('renderStatus').textContent='Mode fenêtre immersive · plein écran système indisponible'}};
document.addEventListener('fullscreenchange',()=>{$('fullscreenToggle').setAttribute('aria-pressed',String(!!document.fullscreenElement))});
const treasureKey='xartists.treasure.local.v1';let treasureRaw=null;try{treasureRaw=localStorage.getItem(treasureKey)}catch{}const treasure=readTreasure(treasureRaw,ids);const reducedFX=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function saveTreasure(){let saved=true;try{localStorage.setItem(treasureKey,JSON.stringify(treasure))}catch{saved=false}updateTreasureCount();return saved}
function updateTreasureCount(){ setChromeText($('treasureCount'),gameLocale.lang,'treasureCount',{keys:treasure.keys.length,claims:treasure.claims.length});inventoryTreasureSnapshot={keys:[...treasure.keys],claims:[...treasure.claims]};syncEquipment() }
function openTreasure(){const spot=nearbyTreasure(inside?.room,player);if(!spot)return false;const id=inside.b.id,dialog=$('treasureDialog'),actions=$('treasureActions'),q=quests[id];actions.replaceChildren();$('treasureStatus').textContent='';clear();$('treasureTitle').textContent=spot.kind==='key'?'Énigme · clé du lieu':'Coffre des découvertes';
 if(spot.kind==='key'){$('treasurePrompt').textContent=treasure.keys.includes(id)?'Clé déjà découverte.':q.question;if(!treasure.keys.includes(id))q.answers.forEach((label,i)=>{const a=document.createElement('button');a.type='button';a.textContent=label;a.onclick=()=>{if(earnKey(treasure,id,q,i)){const saved=saveTreasure();actions.replaceChildren();$('treasureStatus').textContent='Clé obtenue · rejoins le coffre à l’étage.'+(saved?'':' Sauvegarde indisponible.')}else $('treasureStatus').textContent='Essaie une autre réponse.'};actions.append(a)})}
 else{$('treasurePrompt').textContent=treasure.claims.includes(id)?'Relique déjà dans ta collection locale.':treasure.keys.includes(id)?'La clé correspond. Récupère la relique symbolique.':'Trouve la clé dans l’aile du bâtiment.';if(treasure.keys.includes(id)&&!treasure.claims.includes(id)){const a=document.createElement('button');a.type='button';a.textContent='Récupérer la relique';a.onclick=()=>{if(claimChest(treasure,id)){const saved=saveTreasure();actions.replaceChildren();$('treasureStatus').textContent='Relique récupérée · aucun actif réel.'+(saved?'':' Sauvegarde indisponible.')}};actions.append(a)}}
 dialog.showModal();return true;
}
$('treasureClose').onclick=()=>$('treasureDialog').close();$('treasureDialog').addEventListener('close',()=>{clear();last=0;updateHud();$('enter').focus()});updateTreasureCount();
$('enter').onclick=enter;$('vehicle').onclick=vehicle;$('rotateLeft').onclick=()=>yaw-=.35;$('rotateRight').onclick=()=>yaw+=.35;$('overview').onclick=()=>{if(flying(flight)||electricInFlight(electricFlight))return;overview=!overview;$('overview').setAttribute('aria-pressed',String(overview));updateCameraControls()};$('recoverImpact').onclick=()=>{if($('recoverImpact').hidden)return;resetImpacts();driving=false;Object.assign(player,{x:0,z:0});Object.assign(car,{x:5,z:0,heading:Math.PI/2,speed:0});clear();refreshRoute(true);saveCheckpoint();updateHud();$('vehicle').focus()};
$('reset').onclick=()=>{resetImpacts();if(inside)leaveInterior();Object.assign(player,{x:0,z:0});Object.assign(car,{x:5,z:0,heading:Math.PI/2,speed:0});driving=false;marketEntryRequested=false;marketEntryOpen=0;entryAssist=null;entranceStates.clear();entranceDirty=true;target=null;storeGuidedJourney(null);activeJourney=null;$('journeySelect').value='';updateJournal();route=[];routeId=null;yaw=.65;lookElevation=null;overview=false;wideView=false;interiorEye=false;streetEye=true;streetWalkDistance=null;zoom=cameraZoom=1;$('overview').setAttribute('aria-pressed','false');updateCameraControls();clear();saveCheckpoint();const options=$('reset').closest('details');if(options?.open){options.open=false;options.querySelector('summary').focus({preventScroll:true})}updateHud()};
$('visitInterior').onclick=()=>{if(opened&&!inside)enterInterior(opened)};$('leaveBuilding').onclick=()=>{if(!isAirborne(jump))leaveInterior()};
$('tagSave').onclick=()=>{if(inside||driving||!opened)return;if(!setWallArt(wallArt,buildings,opened.id,player,$('tagText').value,$('tagColor').value)){$('tagFeedback').textContent='Saisis un tag de 1 à 12 lettres ou chiffres.';return}$('tagText').value=wallArt[opened.id].text;$('tagFeedback').textContent=saveArt()?'Fresque enregistrée sur ce mur, sur cet appareil.':'Fresque temporaire : stockage indisponible.'};
$('tagErase').onclick=()=>{if(inside||driving||!opened||!eraseWallArt(wallArt,buildings,opened.id,player))return;$('tagText').value='';$('tagFeedback').textContent=saveArt()?'Mur effacé.':'Mur effacé pour cette session.'};
$('muralOpen').onclick=()=>{
 if(inside||driving||gameplayPaused())return;
 const b=nearest(player)?.building;if(!canPaint(b,player))return;
 open(b);$('visitInterior').hidden=true;$('portalText').textContent='Ajoute une signature à la fresque. Elle reste sur cet appareil.';
};
// The native dialog close event is queued. Complete user-initiated closure
// synchronously so the accessible drawer and its inert background never
// disagree in the interval before the next task or paint.
function finishPortalClose(){
 if($('portal').open||(!opened&&!activeQuest&&!accessibleQuizOpen))return;
 const returnToTour=accessibleQuizOpen;accessibleQuizOpen=false;opened=null;activeQuest=null;clear();
 if(returnToTour){setDrawer(true);$('accessibleQuiz').focus()}
}
function closePortalFromUser(){const portal=$('portal');if(portal.open)portal.close();finishPortalClose()}
$('closePortal').onclick=closePortalFromUser;
$('portal').addEventListener('cancel',event=>{event.preventDefault();closePortalFromUser()});
$('portal').addEventListener('close',finishPortalClose);
let talkLauncher='talk',conversationScene=null,conversationText='',conversationSpeechLocale='fr-FR',conversationDirty=false,conversationRenderAt=-Infinity,conversationPresentation=null;
function markDialogue(el,lang){el.lang=lang;el.dir=lang==='ar'?'rtl':'ltr';return el}
function localizedCopy(el,copy){el.textContent=copy.text;markDialogue(el,copy.language);return el}
const dialogueCopy=(source)=>dialogueText(source,gameLocale.lang);
function dialogueSpan(copy){return localizedCopy(document.createElement('span'),copy)}
function setDialogueVoice(copy){conversationText=copy?.text||'';conversationSpeechLocale=copy?.speechLocale||'fr-FR';$('talkVoice').dataset.speechLocale=conversationSpeechLocale;$('talkVoiceControls').hidden=!conversationText;}
function dialogueStatus(){return conversationScene?.speechAnimation==='aperture'?'Voix locale facultative · texte toujours disponible · ouverture abstraite approximative.':conversationScene?.lips?'Voix locale facultative · texte toujours disponible · lèvres approximatives.':conversationScene?'Voix locale facultative · avatar sans lèvres animables · texte disponible.':'Voix locale facultative · texte toujours disponible.'}
function refreshDialogueControls(){for(const [id,source] of [['talkTitle','Conversation de quartier'],['talkRoute','Suivre le conseil'],['talkClose','Retour au jeu']])localizedCopy($(id),dialogueCopy(source));localizedCopy($('talkArtworkDetails').querySelector('summary'),dialogueCopy('Dessin original · Informations'));localizedCopy($('talkVoice'),dialogueCopy('Écouter'));markDialogue($('talkVoiceControls'),gameLocale.lang);}
function presentConversation(canonical,citizen=null,localCanonical=null,activity=''){const view=canonical===localCanonical?localizedResidentStory(canonical,citizen,buildings,gameLocale.lang,placeName):localizedScriptedDialogue(canonical,gameLocale.lang);const message=$('talkMessage');message.replaceChildren(dialogueSpan(view.role.language===gameLocale.lang?view.role:localizedResidentRole(canonical.role,gameLocale.lang)));if(activity){const label=dialogueSpan(localizedActivityLabel(activity,gameLocale.lang));message.append(document.createTextNode(' · '),label)}message.append(document.createTextNode(' : '),dialogueSpan(view.text));markDialogue(message,view.text.language);message.dataset.dialogueLanguage=view.text.language;if(gameLocale.lang!==view.text.language)message.append(document.createElement('br'),dialogueSpan(dialogueFallbackNotice(gameLocale.lang)));setDialogueVoice(view.text);refreshDialogueControls();return view.text;}
function rememberConversation(canonical,citizen=null,localCanonical=null,activity='',portrait=null){conversationPresentation={canonical,citizen,localCanonical,activity,portrait};return presentConversation(canonical,citizen,localCanonical,activity)}
function refreshConversationLanguage(){conversationVoice.stop();if(!conversationPresentation)return;const {canonical,citizen,localCanonical,activity,portrait}=conversationPresentation;presentConversation(canonical,citizen,localCanonical,activity);showGenesisDialogue(portrait,citizen,localCanonical);localizedCopy($('talkVoiceStatus'),dialogueCopy(dialogueStatus()));conversationDirty=true;}
const conversationVoice=createLocalDialogueVoice({onState:s=>{
 const b=$('talkVoice');localizedCopy(b,dialogueCopy(s.state==='pending'||s.state==='speaking'?'Arrêter la voix':'Écouter'));b.setAttribute('aria-pressed',String(s.state==='pending'||s.state==='speaking'));
 const detail=conversationScene?.speechAnimation==='aperture'?s.detail.replace('lèvres approximatives','ouverture abstraite approximative'):conversationScene?.lips?s.detail:s.detail.replace(' · lèvres approximatives','');localizedCopy($('talkVoiceStatus'),dialogueCopy(detail));conversationDirty=true;
}});
function conversationMouth(id){return conversationScene?.id===id&&conversationScene.lips?conversationVoice.mouth(reducedFX):0}
const shotOptions=(scene,aspect)=>({aspect,blocked:scene.room?(x,z,r)=>insideBlocked(scene.room,x,z,r):(x,z,r)=>blocked(x,z,r),ground:scene.room?()=>0:p=>.15+worldGround(p),residentHeight:scene.height,residentRadius:scene.radius,residentFocusHeight:scene.focusHeight});
function stopConversationScene(){
 conversationVoice.stop();conversationScene=null;conversationText='';conversationSpeechLocale='fr-FR';conversationPresentation=null;delete $('talkVoice').dataset.speechLocale;conversationDirty=false;
 $('talkDialog').classList.remove('cinematic-dialogue');$('talkVoiceControls').hidden=true;$('talkArtworkDetails').open=true;
 delete canvas.dataset.conversationResident;delete canvas.dataset.conversationMouth;
}
function conversationCamera(aspect){
 const s=conversationScene;if(!s)return null;
 if(Math.abs(s.aspect-aspect)>.035){const next=conversationShot(s.player,s.resident,shotOptions(s,aspect));if(!next){stopConversationScene();return null;}s.shot=next;s.aspect=aspect;}
 canvas.dataset.conversationResident=s.id;canvas.dataset.conversationMouth=conversationMouth(s.id).toFixed(3);
 return s.shot;
}
function startConversationScene(citizen,portrait,text,lesson){
 setDialogueVoice(text);localizedCopy($('talkVoiceStatus'),dialogueCopy(dialogueStatus()));
 if(!citizen||!gl||!program||inside?.stair||overview||inspection||isAirborne(jump))return false;
 const form=residentForm(portrait?.index),height=Number.isFinite(citizen.dialogueHeight)?citizen.dialogueHeight:1.72*(form?.scale?.[1]||citizen.bodyScale?.[1]||1);
 const s={id:citizen.id,player:{x:player.x,z:player.z},resident:{x:citizen.x,z:citizen.z},height,radius:Number.isFinite(citizen.dialogueRadius)?citizen.dialogueRadius:.36,focusHeight:Number.isFinite(citizen.dialogueFocusHeight)?citizen.dialogueFocusHeight:undefined,text,room:inside?.room||null,lips:citizen.lips!==false&&(!genesisCharacter(citizen.id)||Number.isFinite(citizen.dialogueHeight)),speechAnimation:citizen.dialogueSpeechAnimation==='aperture'?'aperture':null,aspect:canvas.width/Math.max(1,canvas.height),shot:null};
 s.shot=conversationShot(s.player,s.resident,shotOptions(s,s.aspect));if(!s.shot)return false;
 conversationScene=s;conversationDirty=true;conversationRenderAt=-Infinity;
 $('talkDialog').classList.add('cinematic-dialogue');$('talkArtworkDetails').open=false;$('talkVoiceControls').hidden=false;
 localizedCopy($('talkVoiceStatus'),dialogueCopy(dialogueStatus()));
 return true;
}
$('talkVoice').onclick=e=>{
 if(!e.isTrusted||!conversationText||!$('talkDialog').open)return;
 if(conversationVoice.active)conversationVoice.stop();else conversationVoice.start(conversationText,conversationSpeechLocale);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('talkDialog').open){stopConversationScene();}});
window.addEventListener('pagehide',()=>{if($('talkDialog').open)stopConversationScene();});
window.addEventListener('resize',()=>{if(conversationScene)conversationDirty=true;});
window.addEventListener('blur',()=>{if(conversationVoice.active)conversationVoice.stop();});
canvas.addEventListener('webglcontextlost',()=>{if(conversationScene)stopConversationScene();});
const academyDialogue=createAcademyNpcDialogue($('talkDialog'),{
 getLocale:()=>gameLocale.lang,
 onMemory:memory=>{academyMemory=memory;try{localStorage.setItem(academyMemoryKey,JSON.stringify(memory))}catch{}},
 onDestination:id=>{suggestedPlace=buildings.find(b=>b.id===id)||null;$('talkRoute').hidden=!suggestedPlace;},
 onVoiceText:copy=>{if($('talkDialog').open&&copy?.text?.trim()){conversationVoice.stop();setDialogueVoice(copy);localizedCopy($('talkVoiceStatus'),dialogueCopy(dialogueStatus()));}}
});
function showGenesisDialogue(genesis,citizen=null,localCanonical=null){
 const card=$('genesisPortraitCard'),img=$('genesisPortrait'),details=$('talkArtworkDetails');card.hidden=!genesis;details.hidden=!genesis;details.open=true;
 card.dataset.portraitId=genesis?.id??'';
 img.hidden=true;img.getContext('2d')?.clearRect(0,0,img.width,img.height);
 if(!genesis)return;
 const title=$('genesisPortraitTitle'),motifs=$('genesisPortraitMotifs');title.replaceChildren(document.createTextNode(genesis.id+' · '),dialogueSpan(dialogueCopy('Dessin original de Nelson Tuduri')));markDialogue(title,gameLocale.lang);
 const motif=localCanonical&&citizen?localizedResidentStory(localCanonical,citizen,buildings,gameLocale.lang,placeName).portrait:dialogueCopy(genesis.motifs);motifs.replaceChildren(dialogueSpan(motif),document.createTextNode(' '),dialogueSpan(dialogueCopy('Histoire du personnage : fiction. Le statut physique et NFT n’est pas attesté par ce dialogue.')));markDialogue(motifs,motif.language);
 void genesisArtwork(genesis.index).then(art=>{
  if(!art||card.dataset.portraitId!==genesis.id||card.hidden)return;
  const {bitmap,crop}=art;img.width=crop?crop[2]:bitmap.width;img.height=crop?crop[3]:bitmap.height;
  const label=dialogueTemplate('Portrait original '+genesis.id,'Portrait original {name}',{name:genesis.id},gameLocale.lang);img.setAttribute('aria-label',label.text);markDialogue(img,label.language);
  if(crop)img.getContext('2d')?.drawImage(bitmap,...crop,0,0,img.width,img.height);
  else img.getContext('2d')?.drawImage(bitmap,0,0);
  img.hidden=false;
 }).catch(()=>{});
}
function openMuseumArchivist(launcher='talk'){
 if(inside?.b.id!=='museum'||inside.stair||$('talkDialog').open)return false;
 academyDialogue.reset();
 const response=archivistMuseumResponse(progress,mysteryMemory);
 mysteryMemory=response.memory;try{localStorage.setItem(mysteryMemoryKey,JSON.stringify(mysteryMemory))}catch{}
 talkLauncher=launcher;suggestedPlace=null;const portrait=genesisRoster('mystery-archivist');showGenesisDialogue(portrait);$('talkRoute').hidden=true;const spoken=rememberConversation(response,null,null,'',portrait);
 if(launcher==='accessibleArchivist')setDrawer(false);
 const actor=launcher==='talk'?museumArchivist(inside.room,player,elapsed,reducedFX):null;startConversationScene(actor?{...actor,id:'museum-archivist'}:null,null,spoken,null);syncDialogueMission();clear();$('talkDialog').showModal();$('talkClose').focus();return true;
}
function openIntelligenceGuide(launcher='talk'){
 if(!inside||inside.stair||$('talkDialog').open)return false;
 const resident=intelligenceResident(inside.room,player,elapsed,reducedFX);
 if(!resident||(launcher==='talk'&&!resident.close))return false;
 const response=intelligenceDialogue(resident);if(!response)return false;
 academyDialogue.reset();talkLauncher=launcher;suggestedPlace=null;showGenesisDialogue(null);$('talkRoute').hidden=true;
 const spoken=rememberConversation(response);
 if(launcher==='accessibleArchivist')setDrawer(false);
 startConversationScene(launcher==='talk'?{...resident,lips:false,dialogueHeight:1.88}:null,null,spoken,null);syncDialogueMission();clear();$('talkDialog').showModal();$('talkClose').focus();return true;
}
function talkToCitizen(){
 if(flying(flight)||driving||gameplayPaused())return;
 if(inside){
  if(gl&&program&&!inside.stair&&!screenActive&&intelligenceResident(inside.room,player,elapsed,reducedFX)?.close){openIntelligenceGuide();return;}
  if(!gl||!program||inside.b.id!=='museum'||inside.stair||screenActive||!museumArchivist(inside.room,player,elapsed,reducedFX)?.close)return;
  openMuseumArchivist();return;
 }
 const citizen=nearestCrowdCitizen(player,streetCitizens(elapsed));if(!citizen)return;
 const response=residentResponse(citizen,progress,mysteryMemory,daylightTime(elapsed).hour),localResponse=neighborhoodDialogue(citizen,progress,neighborhoodMemory);
 const genesis=genesisCharacter(citizen.id);const dialogue=genesis?{role:genesis.name+' · '+genesis.id,text:genesis.story,destination:genesis.destination||'museum'}:response||stadiumFanDialogue(citizen)||streetGatheringDialogue(citizen)||localResponse||(citizen.museumGuest?{role:'Visiteur du musée',text:'Pour les expositions, passe sous la marquise et retrouve le guide dans le hall.',destination:'museum'}:citizenDialogue(districtAt(citizen.x,citizen.z).id));
 if(citizen.mystery&&response){mysteryMemory=response.memory;try{localStorage.setItem(mysteryMemoryKey,JSON.stringify(mysteryMemory))}catch{}}
 if(localResponse){neighborhoodMemory=localResponse.memory;try{localStorage.setItem(neighborhoodMemoryKey,JSON.stringify(neighborhoodMemory))}catch{}}
 talkLauncher='talk';suggestedPlace=buildings.find(b=>b.id===dialogue.destination)||null;
 const lesson=academyDialogue.open(citizen,progress,academyMemory,placeCatalog);
 const portrait=genesisRoster(citizen.id),displayPortrait=portrait&&localResponse?{...portrait,motifs:localResponse.portraitNote}:portrait;showGenesisDialogue(displayPortrait,citizen,localResponse);
 const label=id=>crowdPose.find(p=>p.id===id)?.name||genesisRoster(id)?.id||id;
 const panel=residentPanel(neighborhoodLife,citizen,daylightTime(elapsed).hour,buildings,label);
 activeResidentPanel=panel;
 $('talkMessage').after(panel);
 attachDistrict(panel,neighborhoodLife,citizen,buildings,label,takeDistrictShuttle);
 const spoken=rememberConversation(lesson||dialogue,citizen,localResponse,citizen.activity,displayPortrait);
 $('talkRoute').hidden=!suggestedPlace;
 startConversationScene(isXA0268(citizen)?{...citizen,dialogueHeight:XA0268_BOUNDS.maxY,dialogueRadius:XA0268_BOUNDS.radius,dialogueFocusHeight:XA0268_FOCUS_HEIGHT,dialogueSpeechAnimation:'aperture',lips:true}:isXA0264(citizen)?{...citizen,dialogueHeight:XA0264_BOUNDS.maxY,dialogueRadius:XA0264_BOUNDS.radius,dialogueFocusHeight:XA0264_FOCUS_HEIGHT,lips:true}:isXA0267(citizen)?{...citizen,dialogueHeight:XA0267_BOUNDS.maxY,dialogueRadius:XA0267_BOUNDS.radius,lips:true}:citizen,portrait,spoken,lesson);syncDialogueMission();clear();$('talkDialog').showModal();(suggestedPlace?$('talkRoute'):$('talkClose')).focus();lesson?.focus();
}
$('talk').onclick=talkToCitizen;
$('talkClose').onclick=()=>$('talkDialog').close();
// The native close event may run before mobileControls removes the gameplay
// inert attribute. Restore only after the actual launcher is usable again.
let dialogueFocusGeneration=0;
function restoreDialogueFocus(launcher){
 const generation=++dialogueFocusGeneration,scene=inside,room=inside?.room,dialog=$('talkDialog');
 let frames=0;
 const sameContext=()=>generation===dialogueFocusGeneration&&!document.hidden&&inside===scene&&inside?.room===room&&launcher?.isConnected&&document.getElementById(launcher.id)===launcher&&!document.querySelector('dialog[open]');
 const fallback=()=>document.activeElement===document.body||document.activeElement===document.documentElement||document.activeElement===launcher||dialog.contains(document.activeElement)||(frames===0&&launcher.id==='accessibleArchivist'&&document.activeElement===$('menuClose'));
 const available=()=>!launcher.disabled&&!launcher.hidden&&!launcher.closest('[inert]')&&launcher.getClientRects().length&&(launcher.id!=='talk'||!gameplayPaused());
 const retry=()=>{
  if(!sameContext()||!fallback())return;
  if(available()){
   launcher.focus({preventScroll:true});
   // Allow one later check for the browser's own delayed focus restoration.
   if(frames>0)return;
  }
  if(++frames<=8)requestAnimationFrame(retry);
 };
 retry();
}
$('talkDialog').addEventListener('close',()=>{activeResidentPanel?.remove();activeResidentPanel=null;stopConversationScene();const fromAccessible=talkLauncher==='accessibleArchivist',launcher=$(talkLauncher);talkLauncher='talk';suggestedPlace=null;academyDialogue.reset();clear();last=0;updateHud();if(fromAccessible)setDrawer(true);restoreDialogueFocus(launcher)});
function currentDialogueMission(){return narrativeStatus(progress).next||null;}
function syncDialogueMission(){const step=currentDialogueMission(),b=step&&buildings.find(b=>b.id===step.id),control=$('talkMission');control.hidden=!b;control.textContent=b?narrativeText(gameLocale.lang,'mission')+' '+step.index+'/48 · '+placeName(b):narrativeText(gameLocale.lang,'resume');gameLocale.mark(control);}
function chooseDialogueRoute(action){
 if(driving)return;
 const mission=currentDialogueMission(),choice=dialogueRouteChoice({action,adviceId:inside?null:suggestedPlace?.id,missionId:mission?.id,storyActive:guidedJourney===NARRATIVE_ID,allowResume:true,validIds:ids});
 if(!choice)return;
 target=buildings.find(b=>b.id===choice.id);if(!target)return;
 if(choice.pauseStory){storeGuidedJourney(null);activeJourney=null;$('journeySelect').value='';updateJournal();}
 if(action==='mission'){storeGuidedJourney(NARRATIVE_ID);activeJourney=NARRATIVE_ID;$('journeySelect').value=NARRATIVE_ID;updateJournal();}
 refreshRoute(true);$('talkDialog').close();updateHud();
}
$('talkRoute').onclick=()=>chooseDialogueRoute('advice');
$('talkMission').onclick=()=>chooseDialogueRoute('mission');
function openDiscoveredService(b){
 if(!progress.visited.includes(b.id)||screenActive||inspection||moduleHost.active)return false;
 const target=moduleTarget(buildings,b.id);if(!target)return false;
 if(pageEmbed)return openNativeService(b);
 setDrawer(false);
 return moduleHost.open({...target,restore:{trigger:'notebook-'+b.id,place:null}});
}
function routeToPlace(b){
 if(isLunarTower(b?.id)){if(!gl||!program||driving||inside)return;target=lunarTowers.find(t=>t.id===b.id);releaseManualWaypoint(cityGPS);refreshRoute(true);setDrawer(false);updateHud();return;}
 if(isAntibesTarget(b?.id)){if(!antibesState?.active||driving||inside)return;const destination=b.id===PROMENADE_ID?promenadeTarget(antibesState):antibesSite;if(!destination)return;target=destination;releaseManualWaypoint(cityGPS);refreshRoute(true);setDrawer(false);updateHud();return;}
 if(!buildings.includes(b)||inside?.b.id===b.id)return;
 releaseManualWaypoint(cityGPS);
 if(!gl||!program){$('accessiblePlace').value=b.id;$('accessibleTour').open=true;$('accessibleVisit').focus();return}
 storeGuidedJourney(null);target=b;refreshRoute(true);setDrawer(false);updateHud();
 showDiscovery(ht(inside?'afterExit':'followMap',{place:placeName(b)}),gameLocale.lang);
}
function routeToDiscovered(b){if(progress.visited.includes(b.id))routeToPlace(b)}

$('clearRoute').onclick=()=>{
 if(!target)return;
 storeGuidedJourney(null);activeJourney=null;$('journeySelect').value='';target=null;refreshRoute(true);updateJournal();updateHud();
 $('clearRoute').hidden=true;directory();$('waypoint').focus({preventScroll:true});
};
let refreshRelics,refreshShops;
const favorites=readFavorites(buildings);
let onlyFavorites=false;
function refreshFavoriteFilter(){
 const filter=$('favoriteFilter');
 filter.textContent=ht('favorites')+' · '+favorites.size;gameLocale.mark(filter);
 filter.setAttribute('aria-pressed',String(onlyFavorites));
}
$('favoriteFilter').onclick=()=>{onlyFavorites=!onlyFavorites;directory()};
let navigationView='notebook',navigationCategory='all';
missionJournal=mountActiveJournal({root:$('activeJournal'),snapshot:()=>({buildings,quests,progress,requested:gameLocale.lang,guided:allLearningRoutes.find(j=>j.id===guidedJourney),target,insideId:inside?.b.id,native:!!(gl&&program)}),onRoute:b=>{
 if($('city-directory').hidden||!buildings.includes(b)||inside?.b.id===b.id||inspection||screenActive||moduleHost.active)return;
 if(guidedJourney&&nextJourneyPlace(guidedJourney)?.id===b.id){activeJourney=guidedJourney;$('journeySelect').value=guidedJourney;missionJournal.collapse();routeToJourney();return;}
 missionJournal.collapse();routeToPlace(b);
}});

function selectNavigationView(view,refresh=true){
 if(!Object.hasOwn(navigationViews,view))return;
 if(navigationView!==view){navigationView=view;navigationCategory='all';$('filter').value='all';$('navigationAvailability').value='all'}
 $('city-directory').dataset.navigationView=navigationView;
 for(const button of document.querySelectorAll('[data-notebook-view]'))button.setAttribute('aria-pressed',String(button.dataset.notebookView===navigationView));
 if(refresh)directory();
}
function directory(){
 missionJournal?.refresh();
 refreshRelics?.();refreshShops?.();refreshArtxLedger();
 const group=$('filter').value,q=$('search').value,availability=$('navigationAvailability').value,list=$('directory');
 const discovered=buildings.filter(b=>progress.visited.includes(b.id));
 refreshFavoriteFilter();
 const matches=navigationRows(onlyFavorites?buildings.filter(b=>favorites.has(b.id)):buildings,{visited:progress.visited,view:navigationView,theme:navigationCategory,group,availability,query:q,position:inside?.returnPos||player,insideId:inside?.b.id,labelFor:placeName});
 $('clearRoute').hidden=!target;
 $('city-directory').dataset.navigationView=navigationView;
 for(const button of document.querySelectorAll('[data-notebook-theme]'))button.setAttribute('aria-pressed',String(button.dataset.notebookTheme===navigationCategory));
 localizedElement('notebookPlacesTitle',ht(navigationView==='map'?'explorePlaces':navigationView==='services'?'visitedServices':'visitedPlaces'));
 const here=inside?placeName(inside.b):onAntibes()?antibesSite.name:districtName(districtAt(player.x,player.z).id);
 localizedElement('notebookLocation',ht('herePlace',{place:here}));
 $('firstJourney').hidden=discovered.length>0;
 $('notebookFilters').hidden=false;$('notebookAvailabilityRow').hidden=navigationView!=='map';
 $('notebookClearFilters').hidden=!onlyFavorites&&!String(q).trim()&&group==='all'&&navigationCategory==='all'&&(navigationView!=='map'||availability==='all');
 $('directoryEmpty').hidden=matches.length>0;
 $('notebookExploreAll').hidden=matches.length>0;
 localizedElement('notebookExploreAll',ht('allPlaces',{n:buildings.length}));
 localizedElement('directoryEmpty',ht(!onlyFavorites&&navigationView!=='map'&&!discovered.length?'empty':'emptyFilter'));
 const visitedMatches=matches.filter(r=>r.discovered).length;
 localizedElement('navigationSummary',ht(navigationView==='map'?'mapSummary':'listSummary',{n:matches.length,visited:visitedMatches,remaining:matches.length-visitedMatches}));
 $('count').textContent=discovered.length+' / '+buildings.length;
 $('towerNotebook').hidden=!progress.visited.includes('lia');
 $('notebookStudio').hidden=!progress.visited.includes('makers-house');
 $('notebookArcade').hidden=!progress.visited.includes('venues');
 $('notebookExtras').hidden=$('notebookStudio').hidden&&$('notebookArcade').hidden;
 $('accessibleQuiz').hidden=!inside?.room.quest;
 $('accessibleObservation').hidden=!!(gl&&program)||inside?.b.id!=='museum';
 const accessibleIntelligence=intelligenceResident(inside?.room,null,0,true);
 $('accessibleArchivist').hidden=!!(gl&&program)||!(inside?.b.id==='museum'||accessibleIntelligence);
 $('accessibleArchivist').textContent=accessibleIntelligence?'Parler à '+accessibleIntelligence.name:'Parler à l’Archiviste';
 $('accessibleObservation').textContent='Mission du musée : Sous la vague'+(waveCompleted?' · terminée':'');
 list.replaceChildren();
 for(const entry of matches){
  const {building:b,discovered:unlocked,here,distance,category}=entry;
  const row=document.createElement('li'),name=document.createElement('span');
  row.dataset.placeId=b.id;row.dataset.discovered=String(unlocked);row.dataset.routeCurrent=String(target?.id===b.id);
  name.textContent=placeName(b);gameLocale.mark(name);
  const detail=document.createElement('small');detail.className='notebook-distance';
  detail.textContent=ht(category)+' · '+localizedDistance(distance,{here,inside:!!inside},gameLocale.lang)+(unlocked?' · '+ht('visitFlag'):'');
  name.append(detail);
  if(unlocked){
   const button=document.createElement('button'),action=document.createElement('span');
   button.id='notebook-'+b.id;button.type='button';button.className='notebook-place';
   const guide=guidanceFor(b);if(guide){const purpose=document.createElement('small');purpose.className='notebook-purpose';purpose.textContent=guide.action;markModule(purpose,guide.locale);name.append(purpose);button.setAttribute('aria-description',guide.action+'. '+guide.limit);}
   action.textContent=ht('open');gameLocale.mark(action);action.className='notebook-action';action.setAttribute('aria-hidden','true');
   button.setAttribute('aria-label',ht('openService',{place:placeName(b)}));button.onclick=()=>openDiscoveredService(b);button.append(name,action);row.append(button);
  }else{
   const lock=document.createElement('small');lock.className='notebook-lock';lock.textContent=ht('locked');gameLocale.mark(lock);name.className='notebook-locked';name.append(lock);row.append(name);
  }
  const routeButton=document.createElement('button');routeButton.type='button';routeButton.className='notebook-route';
  routeButton.textContent=ht(here?'here':gl&&program?(target?.id===b.id?'tracking':'route'):'tour');gameLocale.mark(routeButton);
  routeButton.disabled=here;
  if(target?.id===b.id)routeButton.setAttribute('aria-current','true');
  if(!here)routeButton.setAttribute('aria-label',ht(gl&&program?'routeTo':'tourTo',{place:placeName(b)}));
  routeButton.onclick=()=>unlocked?routeToDiscovered(b):routeToPlace(b);row.append(routeButton);
  const pin=document.createElement('button');
  pin.type='button';pin.className='notebook-pin';
  pin.setAttribute('aria-label',ht('favorite',{place:placeName(b)}));
  const updatePin=()=>{pin.textContent=favorites.has(b.id)?'★':'☆';pin.setAttribute('aria-pressed',String(favorites.has(b.id)))};
  updatePin();
  pin.onclick=()=>{
   const saved=toggleFavorite(favorites,b.id);
   if(onlyFavorites){directory();$('favoriteFilter').focus()}
   else {updatePin();refreshFavoriteFilter()}
   if(!saved)$('navigationSummary').textContent='Favoris conservés uniquement pour cette session.';
  };
  row.append(pin);list.append(row);
  if(unlocked&&b.id==='venues'&&gl&&program&&!here){const gates=document.createElement('li');gates.setAttribute('aria-label','Accès du stade');for(const g of stadiumGates(b)){const go=document.createElement('button');go.type='button';go.className='notebook-route';go.textContent='Porte '+gateLabel(g);go.onclick=()=>{storeGuidedJourney(null);target={...g,name:b.name+' · Porte '+gateLabel(g)};refreshRoute(true);setDrawer(false);updateHud()};gates.append(go)}list.append(gates);}
 }
}
for(const button of document.querySelectorAll('[data-notebook-view]'))button.addEventListener('click',()=>selectNavigationView(button.dataset.notebookView));
for(const button of document.querySelectorAll('[data-notebook-theme]'))button.addEventListener('click',()=>{
 const theme=button.dataset.notebookTheme;if(!Object.hasOwn(navigationThemes,theme))return;
 navigationCategory=theme;directory();
});
function clearNavigationFilters(){
 onlyFavorites=false;
 navigationCategory='all';$('filter').value='all';$('search').value='';$('navigationAvailability').value='all';
}
$('notebookClearFilters').onclick=()=>{clearNavigationFilters();directory();focusNotebookControl($('search'))};
$('notebookFind').onclick=()=>{selectNavigationView('map');focusNotebookControl($('search'))};
$('notebookExploreAll').onclick=()=>{clearNavigationFilters();selectNavigationView('map');focusNotebookControl($('search'))};
$('navigationAvailability').addEventListener('change',directory);
for(const b of buildings){
 const option=document.createElement('option');option.value=b.id;option.textContent=placeName(b);gameLocale.mark(option);
 $('accessiblePlace').append(option);
}
$('accessiblePlace').value='museum';
$('accessibleVisit').onclick=()=>{
 const b=buildings.find(item=>item.id===$('accessiblePlace').value);
 if(!b||flying(flight))return;
 if(inside&&inside.b.id!==b.id)leaveInterior();
 if(!inside&&!flying(flight)){Object.assign(player,b.door);enterInterior(b)}
 clearNavigationFilters();selectNavigationView('notebook');
 $('notebook-'+b.id)?.focus();
};
$('accessibleObservation').onclick=()=>{if(!$('accessibleObservation').hidden&&!$('city-directory').hidden)openWaveObservation(true)};
$('accessibleArchivist').onclick=()=>{if(!$('accessibleArchivist').hidden&&!$('city-directory').hidden&&!moduleHost.active&&!inspection&&!opened&&!parentPaused){if(intelligenceResident(inside?.room,null,0,true))openIntelligenceGuide('accessibleArchivist');else openMuseumArchivist('accessibleArchivist')}};
$('accessibleQuiz').onclick=()=>{
 if(!inside?.room.quest||$('city-directory').hidden)return;
 setDrawer(false);open(inside.b,true);
};
$('accessibleTour').addEventListener('toggle',()=>{if($('accessibleTour').open)clear()});
for(const [label,routes] of [['story',[narrativeRoute]],['quick',learningRoutes],['fullRoutes',completeLearningRoutes]]){const group=document.createElement('optgroup');group.dataset.localeLabel=label;group.label=narrativeText(gameLocale.lang,label);for(const j of routes){const option=document.createElement('option');option.value=j.id;option.textContent=j.id===NARRATIVE_ID?localizedNarrativeRoute(gameLocale.lang).title:j.title;group.append(option)}$('journeySelect').append(group)}
function refreshHudDrawer(){const selectors={'#notebookFind':'searchPlace','#cityAtlasNotebook':'atlas','#heritageAtlasOpen':'worldMap','label[for=filter]':'district','#filter option[value=all]':'allDistricts','label[for=search]':'searchPlace','label[for=navigationAvailability]':'visitState','#navigationAvailability option[value=all]':'allLocations','#navigationAvailability option[value=undiscovered]':'undiscovered','#navigationAvailability option[value=discovered]':'visited','#notebookClearFilters':'clear','#favoriteFilter':'favorites','#city-directory .xa-pass p':'noWallet'};for(const [selector,key] of Object.entries(selectors)){const el=document.querySelector(selector);if(el){el.textContent=ht(key);gameLocale.mark(el)}}for(const el of document.querySelectorAll('[data-notebook-theme]')){el.textContent=ht(el.dataset.notebookTheme);gameLocale.mark(el)}for(const el of $('filter').options)if(el.value!=='all'){el.textContent=districtName(el.value);gameLocale.mark(el)}$('search').placeholder=ht('searchHint');$('menuClose').setAttribute('aria-label',ht('closeNotebook'));}
function refreshLocaleRoutes(){refreshHudDrawer();for(const option of $('accessiblePlace').options){const b=buildings.find(b=>b.id===option.value);if(b){option.textContent=placeName(b);gameLocale.mark(option)}}const select=$('journeySelect');for(const group of select.querySelectorAll('optgroup[data-locale-label]'))group.label=narrativeText(gameLocale.lang,group.dataset.localeLabel);const story=select.querySelector('option[value='+NARRATIVE_ID+']'),free=select.querySelector('option[value=""]');if(story)story.textContent=localizedNarrativeRoute(gameLocale.lang).title;if(free)free.textContent=narrativeText(gameLocale.lang,'free');if(!$('city-directory').hidden)directory();if(opened)updatePortalModuleText(opened,accessibleQuizOpen);if(inside)updateTerminalGuidance()}
refreshLocaleRoutes();
$('journeySelect').value=activeJourney||'';
$('journeySelect').addEventListener('change',()=>{
 activeJourney=$('journeySelect').value||null;
 if(!activeJourney&&guidedJourney){storeGuidedJourney(null);target=null;refreshRoute(true);updateHud()}
 updateJournal();
});
function focusNotebookControl(control){
 const panel=$('city-directory'),header=panel.querySelector('.drawer-head');
 const p=panel.getBoundingClientRect(),c=control.getBoundingClientRect(),h=header?.getBoundingClientRect();
 panel.scrollTop=notebookControlScroll({scrollTop:panel.scrollTop,maxScroll:Math.max(0,panel.scrollHeight-panel.clientHeight),controlTop:c.top,controlBottom:c.bottom,panelTop:p.top,panelBottom:p.bottom,headerBottom:h?.bottom??p.top});
 control.focus({preventScroll:true});
}
$('notebookRoutes').onclick=()=>focusNotebookControl($('journeySelect'));
let selectedParcel=null,parcelTrigger=null;
function routeToParcel(p){
 if(!p||!gl||!program){showDiscovery(chrome('parcelNoGL'),gameLocale.lang);return false}
 if($('parcelOfferDialog').open)$('parcelOfferDialog').close();storeGuidedJourney(null);target=p;refreshRoute(true);if(!$('city-directory').hidden)setDrawer(false);updateHud();showDiscovery(chrome(inside?'exitThenPlace':'greenWaypoint',{place:p.name}),gameLocale.lang);return true;
}
function showParcelOffer(p,trigger){
 if(!p||!parcelSaleInfo(p.id)||moduleHost.active||screenActive||inspection)return;
 selectedParcel=p;parcelTrigger=trigger;clear();$('parcelOfferTitle').textContent=p.name;$('parcelOfferDetails').textContent=p.area+' m² · '+p.district+' · '+p.use;
 $('parcelVisit').disabled=!(gl&&program);$('parcelPreview').disabled=pageEmbed;$('parcelOfferDialog').showModal();$('parcelOfferClose').focus();
}
for(const p of plotCatalogue){const card=document.createElement('article');card.className='parcel-card';const h=document.createElement('h3');h.textContent=p.name;const info=document.createElement('p');info.textContent=p.area+' m² · '+p.use;const status=document.createElement('p');status.className='parcel-sale-status';status.textContent='Vente EGLD · titre NFT non émis';const actions=document.createElement('div');actions.className='parcel-actions';const route=document.createElement('button');route.type='button';route.textContent='Y aller';route.id='route-'+p.id;route.onclick=()=>routeToParcel(p);const offer=document.createElement('button');offer.type='button';offer.id='offer-'+p.id;offer.textContent='Fiche / aperçu';offer.onclick=()=>showParcelOffer(p,offer);actions.append(route,offer);card.append(h,info,status,actions);$('parcelCards').append(card)}
$('notebookParcels').onclick=()=>{$('cityParcels').scrollIntoView({block:'start'});$('parcelCards').querySelector('button')?.focus({preventScroll:true})};
$('parcelOfferButton').onclick=()=>showParcelOffer(plotById(freeParcelHere()?.id),$('parcelOfferButton'));
$('parcelVisit').onclick=()=>routeToParcel(selectedParcel);
$('parcelPreview').onclick=()=>{const p=selectedParcel;if(!p||pageEmbed)return;$('parcelOfferDialog').close();openLocalActivity('architecture',parcelTrigger?.id||'parcelOfferButton',p.id)};
$('parcelOfferClose').onclick=()=>$('parcelOfferDialog').close();
$('parcelOfferDialog').addEventListener('close',()=>{clear();last=0;updateHud();if(parcelTrigger&&!parcelTrigger.hidden&&!moduleHost.active)parcelTrigger.focus({preventScroll:true})});

function routeToJourney(){
 target=nextJourneyPlace(activeJourney);
 if(!target)return;
 releaseManualWaypoint(cityGPS);
 storeGuidedJourney(activeJourney);refreshRoute(true);updateHud();
 if(!gl||!program){$('accessiblePlace').value=target.id;$('accessibleTour').open=true;$('accessibleVisit').focus();return}
 setDrawer(false);
 if(inside?.b.id!==target.id)showDiscovery(ht('followMap',{place:placeName(target)}),gameLocale.lang);
 else showDiscovery(ht('quizGuide'),gameLocale.lang);
}
$('journeyNext').onclick=routeToJourney;
function startLearningRoute(id){
 activeJourney=id;$('journeySelect').value=id;updateJournal();routeToJourney();
}
$('guideMuseum').onclick=()=>startLearningRoute('collectionneur');
for(const button of document.querySelectorAll('[data-start-journey]')){
 button.onclick=()=>startLearningRoute(button.dataset.startJourney);
}
updateJournal();
$('search').addEventListener('input',directory);$('filter').addEventListener('change',directory);directory();
function openAccessibleTour(){setDrawer(true);$('accessibleTour').open=true;$('accessiblePlace').focus()}
$('fallbackOpen').onclick=openAccessibleTour;
function accessibleScene(show){
 $('exhibitionRoutes').hidden=show;
 $('moonRoute').textContent=show?'Lire la présentation du quartier':'Indiquer le belvédère';for(const b of document.querySelectorAll('[data-lunar-route]'))b.disabled=show;
 $('miniMapPanel').hidden=show;$('fallbackStage').hidden=!show;$('world').hidden=show;$('labels').hidden=show;
 document.querySelector('.play-dock').hidden=show;
}
try{init();syncLocalDraft();renderStatus('rendered')}
catch{gl=null;program=null;renderStatus('accessible');accessibleScene(true);openAccessibleTour()}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();museumPbr.reset();if(electricInFlight(electricFlight)){if(electricLaunch){Object.assign(car,electricLaunch);Object.assign(player,{x:car.x,z:car.z});}electricFlight=electricGround();electricLaunch=null;flightTrial=flightTrialIdle();driving=false;saveCheckpoint();}if(onAntibes()){saveCheckpoint();try{antibesSaved=JSON.parse(localStorage.getItem(ANTIBES_CHECKPOINT_KEY)||'null')}catch{}Object.assign(player,ANTIBES_RETURN)}antibesState=null;setTerrainOverride(null);antibesNearBuffer=antibesFarBuffer=antibesConnectorBuffer=null;antibesFailed=false;$('antibesRoute').disabled=true;$('antibesPromenadeRoute').disabled=true;canvas.dataset.promenadeOpen='0';canvas.dataset.antibesState='unavailable';if(film)finishFilm('context-lost');closeInspection(false);closeWorldScreen();$('worldScreen').hidden=true;museumStone?.dispose();museumStone=null;streetAshlar?.dispose();streetAshlar=null;wheelSurfaceFX?.suspend();hdrEnvironment?.dispose();hdrEnvironment=null;surfacePack?.dispose();surfacePack=null;starSky?.dispose();starSky=null;canalReflection?.dispose();canalReflection=null;waterMemoryBuffer=null;waterMemoryFallbackBuffer=null;gl=null;program=null;marketScreens=null;genesisRenderer=null;genesisQueue=[];interiorBuffer=null;ceilingBuffer=null;ceilingRoom=null;museumDoorBuffer=null;draftBuffer=null;accessibleScene(true);renderStatus('interrupted')});canvas.addEventListener('webglcontextrestored',()=>{try{init();syncLocalDraft();accessibleScene(false);renderStatus('restored')}catch{gl=null;program=null}});
for(const q of museumDoors()){const row=document.createElement('li');row.textContent=q.number+' · '+q.label;$('museumDoorList').append(row)}
function openOutdoorArt(work){
 clear();$('outdoorArtTitle').textContent=work.name+' · '+work.subtitle;
 $('outdoorArtDescription').textContent=work.description;
 $('outdoorArtObservation').textContent=work.observation;
 $('outdoorArtSource').textContent=work.source;
 $('outdoorArtDialog').showModal();
}
for(const work of outdoorArtWorks){
 const go=document.createElement('button');go.type='button';go.dataset.outdoorArt=work.id;go.textContent=work.name+' · '+work.subtitle;
 go.onclick=()=>{if(!gl||!program){openOutdoorArt(work);return}if(driving){$('waypoint').textContent='Jardin des formes · quitte le véhicule pour poursuivre à pied';return}target=work;refreshRoute(true);setDrawer(false);updateHud()};
 $('outdoorArtRoutes').append(go);
}
const physicsRouteButton=document.createElement('button');physicsRouteButton.type='button';physicsRouteButton.id='physicsPracticeRoute';physicsRouteButton.textContent=physicsPractice.name+' · défi des 3 cibles';
physicsRouteButton.onclick=()=>{if(!gl||!program){$('waypoint').textContent='Atelier physique · nécessite la ville 3D';return}if(driving){$('waypoint').textContent='Atelier physique · quitte le véhicule pour poursuivre à pied';return}storeGuidedJourney(null);target=physicsPractice;refreshRoute(true);setDrawer(false);updateHud()};
$('outdoorArtRoutes').append(physicsRouteButton);
$('outdoorArtClose').onclick=()=>$('outdoorArtDialog').close();
$('outdoorArtDialog').addEventListener('close',()=>{clear();last=0;(!gl||!program?document.querySelector('[data-outdoor-art]'):$('enter'))?.focus()});
let currentMallUnit=null,mallAccessible=false;const mallVisitNotes=mallVisitMemory();
function openMallUnit(unit,accessible=false){
 if(!mallUnits.includes(unit)||!(accessible?(!gl||!program):inside?.room.mallScene&&mallNearUnit(inside.room,player)===unit))return;
 const dossier=mallDossier(unit);clear();currentMallUnit=unit;mallAccessible=accessible;
 $('mallUnitTitle').textContent=dossier.title;$('mallUnitDetails').textContent=dossier.details;$('mallUnitStatus').textContent=dossier.status;
 $('mallUnitGreeting').textContent=mallVisitNotes.greeting(unit.id);
 $('mallUnitBookmark').textContent=mallVisitNotes.has(unit.id)?'Retirer du repérage':'Repérer pour une visite';
 $('mallUnitDialog').showModal();
}
$('mallUnitBookmark').onclick=()=>{if(!currentMallUnit||(!mallAccessible&&!inside?.room.mallScene))return;const marked=mallVisitNotes.toggle(currentMallUnit.id);$('mallUnitBookmark').textContent=marked?'Retirer du repérage':'Repérer pour une visite';$('mallUnitNote').textContent=marked?'Repère local de cette session. Aucun droit ou engagement.':'Repère retiré.';};
$('mallUnitClose').onclick=()=>$('mallUnitDialog').close();
$('mallUnitDialog').addEventListener('close',()=>{currentMallUnit=null;$('mallUnitNote').textContent='';clear();last=0;$(mallAccessible?'shopGuide':'enter').focus();mallAccessible=false;});
let secretPathClosePending=false;
function openSecretPathDialog(){
 clear();$('secretPathProgress').textContent=secretPathSession.open+' / '+SECRET_PATH_SEGMENTS+' portions accessibles · '+secretPathSession.date+' UTC. '+(secretPathSession.open<SECRET_PATH_SEGMENTS?'Une nouvelle portion ouvre chaque jour UTC après rechargement.':'Le chemin est complet.');
 $('secretPathDialog').showModal();secretPathClosePending=true;
}
// Native close events are queued. Restore the authoritative input state on
// the user's actual close action, then ignore its late event so a fresh
// pointer/keyboard press cannot be cancelled by stale dialog cleanup.
function finishSecretPathClose(){
 if($('secretPathDialog').open||!secretPathClosePending)return;secretPathClosePending=false;
 clear();last=0;
 const state=mobileControls.syncInputState();
 const launcher=!gl||!program?$('secretPathRoute'):$('enter');
 if(!state?.blocked||!gl||!program){if(!launcher.closest('[inert]'))launcher.focus({preventScroll:true})}
}
function closeSecretPathFromUser(){const dialog=$('secretPathDialog');if(dialog.open)dialog.close();finishSecretPathClose()}
$('antibesRoute').onclick=()=>routeToPlace(antibesSite);
$('antibesPromenadeRoute').onclick=()=>{const destination=promenadeTarget(antibesState);if(destination)routeToPlace(destination)};
$('secretPathRoute').onclick=()=>{if(!gl||!program){openSecretPathDialog();return}if(driving){$('waypoint').textContent='Le Chemin secret · visite à pied';return}target=secretPathSite;refreshRoute(true);setDrawer(false);updateHud()};
$('secretPathClose').onclick=closeSecretPathFromUser;
$('secretPathContinue').onclick=()=>{
 closeSecretPathFromUser();if(!gl||!program||!secretPathCartelNear(player))return;
 yaw=secretPathSite.yaw;lookElevation=null;overview=false;wideView=false;
 if(reducedFX)return;const fade=$('secretPathFade');fade.hidden=false;fade.classList.remove('secret-path-fade');void fade.offsetWidth;fade.classList.add('secret-path-fade');
};
$('secretPathFade').addEventListener('animationend',()=>{$('secretPathFade').hidden=true;$('secretPathFade').classList.remove('secret-path-fade')});
$('secretPathDialog').addEventListener('cancel',event=>{event.preventDefault();closeSecretPathFromUser()});
$('secretPathDialog').addEventListener('close',finishSecretPathClose);
for(const site of civicLandmarks){const go=document.createElement('button');go.type='button';go.dataset.civicLandmark=site.id;go.textContent=site.name+' · parvis extérieur';go.onclick=()=>{if(!gl||!program)return;target=site;refreshRoute(true);setDrawer(false);updateHud()};$('exhibitionRoutes').append(go)}
for(const button of document.querySelectorAll('[data-exhibition-route]')){
 button.onclick=()=>{
  const site=exhibitionSites.find(s=>s.dir===button.dataset.exhibitionRoute);
  if(!site||!gl||!program)return;
  target=site;refreshRoute(true);setDrawer(false);updateHud();
 };
}
$('moonRoute').onclick=()=>{
 if(!gl||!program){
  const story=document.querySelector('.moon-heraldry');
  if(story){story.open=true;story.querySelector('summary')?.focus()}
  return;
 }
 target=silverMoon;refreshRoute(true);setDrawer(false);updateHud();
};
function guideCanal(id){
 const destination=canalRouteTarget(id);if(!destination)return;
 if(inside){$('waypoint').textContent='Sors du bâtiment pour choisir un itinéraire du canal';return;}
 if(!gl||!program){$('waterMemoryDialog').showModal();return}
 if(driving){$('waypoint').textContent='La mémoire des eaux · descends du véhicule pour la promenade';return}
 target=destination;refreshRoute(true);setDrawer(false);updateHud()
}
$('waterMemoryRoute').onclick=()=>guideCanal($('waterMemoryStop').value);
$('waterMemoryClose').onclick=()=>$('waterMemoryDialog').close();$('waterMemoryDialog').addEventListener('close',()=>{clear();last=0;(!gl||!program?$('waterMemoryRoute'):$('enter')).focus()});
for(const button of document.querySelectorAll('[data-lunar-route]'))button.onclick=()=>{const t=lunarTowers.find(t=>t.id===button.dataset.lunarRoute);if(t){if($('moonInfoDialog').open)$('moonInfoDialog').close();routeToPlace(t);}};
$('moonInfoClose').onclick=()=>$('moonInfoDialog').close();
$('moonInfoDialog').addEventListener('close',()=>{clear();last=0;$('enter').focus()});

const locationParams=new URLSearchParams(location.search);
$('filmOpen').hidden=locationParams.get('filmPreview')!=='1';
if(locationParams.get('place')===secretPathSite.id&&!pageEmbed&&gl&&program){Object.assign(player,secretPathSite.door);yaw=secretPathSite.yaw;target=secretPathSite;initAntibes();saveCheckpoint();openSecretPathDialog();}
if(locationParams.get('place')===waterMemorySite.id&&!pageEmbed){Object.assign(player,waterMemorySite.door);yaw=waterMemorySite.yaw;target=waterMemorySite;saveCheckpoint();}
if(locationParams.get('place')===silverMoon.id){
 Object.assign(player,silverMoon.door);yaw=Math.PI;saveCheckpoint();
}
const lunarRequested=lunarTowers.find(t=>t.id===locationParams.get('place'));if(lunarRequested&&gl&&program&&!pageEmbed){target=lunarRequested;refreshRoute(true);}
const requested=buildings.find(b=>b.id===locationParams.get('place'));
const pageJourney=!pageEmbed&&requested?routeFromPage(locationParams.get('journey'),requested.id):null;
if(pageJourney){storeGuidedJourney(pageJourney.id);activeJourney=pageJourney.id;$('journeySelect').value=pageJourney.id;updateJournal()}
if(requested){Object.assign(player,requested.door);enterInterior(requested,new URLSearchParams(location.search).get('room'))}
if(pageEmbed){window.addEventListener('message',event=>{if(event.origin!==window.location.origin||event.source!==window.parent||event.data?.type!=='xa:spatial-pause'||typeof event.data.paused!=='boolean')return;parentPaused=event.data.paused;if(parentPaused)closeInspection(false);clear();last=0});document.documentElement.classList.add('page-embed');for(const a of document.querySelectorAll("#city-directory a[href*='view=page'],#moduleLink")){a.target='_blank';a.rel='noopener'}$('serviceOpen').textContent='Utiliser le service de cette page';}
if(guidedJourney&&!lunarRequested&&![waterMemorySite.id,secretPathSite.id].includes(locationParams.get('place'))){
 // Resolve the explicit page stop only after the link and progress are read.
 // A returning player may already have a saved journey on initial load.
 const stop=initialJourneyStop(guidedJourney,progress,pageJourney?requested.id:null);target=buildings.find(b=>b.id===stop)||null;refreshRoute(true);
 if(target&&(!gl||!program))$('accessiblePlace').value=target.id;
}
const requestedPlot=plotById(locationParams.get('parcel'));if(requestedPlot&&!requested){if(gl&&program){storeGuidedJourney(null);target=requestedPlot;refreshRoute(true)}else{setDrawer(true);$('cityParcels').scrollIntoView({block:'start'})}}
window.addEventListener('storage',e=>{if(e.key===DRAFT_KEY&&!pageEmbed)syncLocalDraft()});
window.addEventListener('pagehide',()=>{archivesPbr.dispose();museumPbr.dispose();if(!intro&&!film){clear();saveCheckpoint()}});$('moduleLink').addEventListener('click',saveCheckpoint);updateHud();if(locationParams.get('film')==='heist'&&!requested){const at=locationParams.has('filmAt')?Number(locationParams.get('filmAt')):null;startFilm(at)}else if(locationParams.get('intro')==='1'&&!requested)startIntro();requestAnimationFrame(frame);
void loadPlaceCatalog().then(data=>{placeCatalog=data;updatePlaceInformation()});

$('musicPlay').onclick=()=>void music.toggle();$('musicPrev').onclick=()=>music.step(-1);$('musicNext').onclick=()=>music.step(1);$('musicTrack').onchange=e=>music.select(e.target.value);$('musicVolume').oninput=e=>music.setVolume(Number(e.target.value)/100);
const ambientControl=$('ambientToggle');
let ambientStorage=null;try{ambientStorage=window.localStorage}catch{}
const ambientPreference=createAmbientPreference({storage:ambientStorage,
 createAudio:()=>createLuxuryAmbience(window.AudioContext||window.webkitAudioContext),
 canStart:()=>!!gl&&!!program&&!document.hidden&&!film&&!intro&&!parentPaused,
 onAudio:audio=>{ambience=audio;audioAt=-1},
 onState:({enabled,phase})=>{
  ambientControl.setAttribute('aria-pressed',String(enabled));
  setSurface(ambientControl,surface(({off:'ambientOff',waiting:'ambientWaiting',starting:'ambientStarting',running:'ambientRunning',unavailable:'ambientUnavailable'})[phase]||'ambientUnavailable'));
 }
});
ambientControl.onclick=event=>{void ambientPreference.toggle(event.isTrusted)};
function unlockAmbient(event){
 if(!event.isTrusted||event.target?.closest?.('#ambientToggle')||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
 if(event.type==='keydown'&&event.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
 if(event.type==='pointerup'&&event.button!==0)return;
 if(navigator.userActivation&&navigator.userActivation.isActive===false)return;
 void ambientPreference.gesture(true);
}
// Keyboard and mouse/touch gestures cover actual gameplay input. Nothing plays merely on load.
for(const type of ['pointerup','click','keydown'])window.addEventListener(type,unlockAmbient,{capture:true,passive:true});
canvas.addEventListener('webglcontextlost',()=>ambientPreference.suspend());

$('cityMarket').onclick=()=>openArtDialog('cityMarket');
$('artBudget').oninput=()=>{artWallPageIndex=0;updateArtDialog()};
function turnArtWallPage(direction){
 const previous=artWallPageIndex;
 artWallPageIndex+=direction;updateArtDialog();
 if(inside?.b.id==='market'&&previous!==artWallPageIndex)
  artRailTransition=createArtRailTransition(artWallVisibleRows,direction,Date.now(),artRailMotionQuery.matches);
 // Genuine grid transition only; the fixed 3D frames switch their displayed works.
 const items=$('artWallItems');
 if(typeof items.animate==='function'&&!artRailMotionQuery.matches)
  items.animate([{transform:'translateX('+direction*14+'px)',opacity:.45},{transform:'translateX(0)',opacity:1}],{duration:220,easing:'ease-out'});
}
$('artWallPrev').onclick=()=>turnArtWallPage(-1);$('artWallNext').onclick=()=>turnArtWallPage(1);
$('artBudgetReset').onclick=()=>{$('artBudget').value='';artWallPageIndex=0;updateArtDialog();$('artBudget').focus()};
for(const [id,action] of [['artBrowse','buy'],['artSell','sell'],['artRecover','recover']])$(id).onclick=()=>openCityCommerce(action,artTrigger);
$('artWallButton').onclick=showArtWall;$('artWallRefresh').onclick=refreshArtWall;$('artWallClose').onclick=()=>$('artWallDialog').close();
let vendingTrigger='artVending';
function openVendingDossier(trigger){if($('vendingDialog').open)return false;vendingTrigger=trigger;$('vendingBody').replaceChildren(...vendingCopy().map(line=>{const p=document.createElement('p');p.textContent=line;return p}));$('vendingDialog').showModal();return true}
$('artVending').onclick=()=>openVendingDossier('artVending');
$('vendingClose').onclick=()=>$('vendingDialog').close();
$('vendingDialog').addEventListener('close',()=>{clear();last=0;const back=$(vendingTrigger);if(back&&!back.hidden)back.focus({preventScroll:true})});
$('artWallDialog').addEventListener('close',()=>{artFrameSelection=null;renderReadOnlyFrame();clearTimeout(artRefreshTimer);artRefreshTimer=0;neltudExhibits.close();clearTimeout(artExpiryTimer);artExpiryTimer=0;clear();last=0;if(!moduleHost.active)$(artTrigger).focus({preventScroll:true})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('artWallDialog').open)updateArtDialog()});

refreshRelics=mountRelics(buildings,()=>progress.visited,b=>{
 if(!gl||!program){$('accessiblePlace').value=b.id;$('accessibleTour').open=true;$('accessibleVisit').focus();return}
 storeGuidedJourney(null);target=b;refreshRoute(true);setDrawer(false);updateHud();
 showDiscovery(chrome(inside?'exitThenPlace':'followPlace',{place:placeName(b)}),gameLocale.lang);
});

// Both the actual atlas marker and the journal route to the same existing
// canonical doorway/approach; no teleport, shop entitlement or transaction.
function guideShop(shop,stop){
  if(driving||!shop||shopRouteTarget(shop.id)!==shop)return;
  releaseManualWaypoint(cityGPS);
  if(shop.id==='stage-hall'&&mallStop(stop)){mallDestination=stop;
   if(!gl||!program){if(stop==='GH-04'){openMallUnit(mallUnits.find(u=>u.id===stop),true);return;}}
   else if(inside?.room.mallScene){mallNavigation(true);setDrawer(false);updateHud();return;}
  }
  if(!gl||!program){
   $('accessiblePlace').value=shop.service;$('accessibleTour').open=true;$('accessibleVisit').focus();return;
  }
  storeGuidedJourney(null);target=shop;refreshRoute(true);setDrawer(false);updateHud();
  showDiscovery(chrome(inside?'exitThenPlace':route.length>1?'followGreen':'followWaypoint',{place:shopName(shop,gameLocale.lang)}),gameLocale.lang);
}
refreshShops=mountShopRoutes({
 locale:()=>gameLocale.lang,
 position:()=>inside?.returnPos||player,
 mode:()=>!gl||!program?'accessible':driving?'car':inside?.room.mallScene?'mall':'foot',
 guide:guideShop,
 guideMarket:()=>{const b=buildings.find(b=>b.id==='market');if(b&&!driving)routeToPlace(b)}
});
if(!pageEmbed&&['#cityRelics','#cityShops','#cityMarket'].includes(location.hash)){
 const section=$(location.hash==='#cityMarket'?'cityShops':location.hash.slice(1));
 if(section){
  setDrawer(true);section.open=true;section.scrollIntoView({block:'start'});
  section.querySelector('summary').focus({preventScroll:true});
  if(location.hash==='#cityMarket')openArtDialog('cityMarket');
 }
}

const mobileControls=mountMobileControls({document,window,available:()=>!!gl&&!!program,paused:gameplayPaused,cancel:releaseControlInput,locale:()=>gameLocale.lang});
