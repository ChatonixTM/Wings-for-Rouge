/* world-people.js - BOARD 724a + 724g, THE PEOPLE OF THE WORLD (Wings for Rouge). Trunks, Nov 4 2026.
   Marth, Nov 4 2026, verbatim: "ADD ALL THE NPCS" / "ADD THE BUILDINGS" / "ITS BEEN ALMOST A MONTH IVE BEEN WORKING ON THIS AND VISUALLY NOTHING CHANGED" /
   "Speed tf up". Plan: PLAN_724_PEOPLE_WHO_REMEMBER_HER_2026-11-04.md (units 724a "talk to anyone" and 724g "a town is data").

   WHAT ROUGE SEES: townsfolk in the real places she flies to. At Dunn's River: guides leading hand-in-hand chains up the falls, bathers in the pools,
   people on the beach (sitting, standing, wading), vendors at the foot, walkers on every street and path, small crowds at the hotels and piers.
   The same people every visit: everything is generated from the place's id (724g), so a place is DATA, never hand-placed.
   Land within 2.5 m of anyone and the button she uses for signs becomes 💬; one tap and they turn, wave and say one line (724a, DRAFT words).

   REUSED, NOT REWRITTEN (MBAEEMP): the CC0 Quaternius people already in models.js (LICENSES.md), loaded by people.js's own loader and clips;
   WFR_WORLD (world712-frame.js) for every lat/lon; the Dunn's patch's own ground (dunns712G) and its baked roads, falls terraces and POIs
   (world712-dunns.js, OSM, ODbL, credited on screen by the patch); the game's say() for the line and nearPeople676 for the island's own people.
   NEW, because nothing like it existed: a crowd that costs a few draws. Each model's clips are baked ONCE into a vertex-animation texture
   (half floats: every vertex's position and normal, every frame) and drawn as ONE InstancedMesh per model and distance band; the far band shares
   the same vertices with a shorter index (700 triangles, worked out once: tools/bake-859-far.js), and everyone wears parts of both models of
   their pair (859, THE WARDROBE). One material program for all of it, compiled on the island at load
   (the people root sits in the scene from the start with nothing to draw), so no new program ever compiles at a crossing (dunns712 C5).

   THE PAGE HANDS IT (tools/wiring/wire-724-people.js): WFR_PEOPLE724.init(ctx) once, tick(dt) each frame (above the travel zone's branch, so it runs
   in both), near(S) inside signTick (priority: hermits, signs, mentors, THEN people; on the ground only), talk(target) on the button's press.
   ctx = { THREE, scene, renderer, camera, S, say, near676, H, groundAt, D: DUNNS712, dG: dunns712G, dData: dunns712Data, WATER, TR: TRAVEL712,
           classic: () => bool }

   PLACES ARE DATA: addPlace({ id, name, lat, lon, r, host?, ground?, spots?, build?, lines? }). host() returns an Object3D whose matrixWorld maps
   the place's own metres (WFR_WORLD.frame(place): x east, z south) into the world, and ground(lx, lz) the ground's y in that space (Dunn's).
   With no host the place is put by lat/lon through the travel frame (TRAVEL712.f) and stands on H() (Antigua, Tahoe, any streamed tile).
   spots: [{ kind: 'square' | 'street' | 'beach', lat, lon, r, n, to: [lat, lon] }] (a street runs from lat/lon to `to`).

   THE WORLD FEATURES HOOK (written against its spec, the module is not landed yet): if window.WFR_FEATURES.onTile(cb) exists (now or later), each
   tile cb(tile) with tile.buildings = [{ lat, lon } | { ll: [lat, lon] } | { x, z } (with tile.frame, a WFR_WORLD frame)], optional w, d or r (m),
   tile.landuse = [{ kind, lat, lon }] and tile.key (or z, x, y) gets townsfolk by its doors, seeded by the tile key; WFR_FEATURES.onDrop(cb), if
   present, takes them away. featureTile(tile) / featureDrop(key) are the same doors for a caller that prefers to push.

   Every number and every word is DRAFT for Marth's pen. */
window.WFR_PEOPLE724 = (function () {
  'use strict';
  var FAR859 = { man1: [3082, 17328, 'DAAGABEABgAMABcAGAAWABEAGAAUABYAEQAWAAwAGwAGABcABgAbABgAGAAbABQAJwA2ADMAMwApACcAKQAzADQAMQAnACkAPQA0ADMAPQAzADYARgAxAEcAMQBGACcARgA2ACcARwBNAEYANgBNAD0ATQA2AEYAWgBRAGUAZQBWAGkAVgBlAFEAYgBmAGQAZgBaAGQAUQBaAGYAVgBmAGIAaQBWAGIAgQCEAJQAgQB3AIIAdwCBAHQAdAB/AHcAiwCEAIIAgQCCAIQAkQCUAJUAlQCUAJsAlAB/AHQAfwCUAJEAhACbAJQAgQCUAHQAmwCEAIsAogCvAJwApACiAJwAogCkAKYArwCmAKQApgCvAKIA0ADDALwAvAC0ANAA8wC2AMAAtgD/APEA8wDAAMMA8QC0ALYA/wC2APMA3gDrAOgAwwDQAN4AwwDeAOgAwwDoAPMA7AC0APEAtADsANAA6wDeAOwA7ADeANAABAEHAREBEQELAQgBBwELAREBBwEIAQsBBwEEAQgBNAEfAScBJAEuAScBLgE0AScBNAEXAR8BYwEaAVUBJAEaAVcBJAFXAS4BFwFVARoBGgFjAVcBQwE0AS4BTgFDAUwBTAFDAS4BTAEuAVcBFwE0AV4BFwFeAVUBNAFOAVABUAFeATQBNAFDAU4BnQHOAZ8B0AGdAZ8BegEKAu0BegHvAZgBnwHOAdEBzAHOAZ0BdgLCAaYBvwG4AcIBegLCAXYCuAGmAcIB0gGfAdEBnwHSAY0C/gHoAeEB7QHSASwCmAGPAXoBLALvAe0B9wHtAQoC3gHdAQwC4QHeAQwCDALdAY8B2gEKAnoBCgLaAegBegHdAdkB3QF6AY8BCwL+AeEBAQKYATACBQIBAjACBQIwAgYC4QEMAgsC6AH+AQoCegHZAdoBCgL+ARUCDAK/AQsC/gELAhUC9wGjAtIBwgEjAhUCCwLCARUCwgELAr8BDAK4Ab8BIwLCAXoC7QH3AdIB0QHOASwC0gHRASwCmAHMAS8CMAKYAS8CMALHAQYCowKNAtIB0AHHAZ0BLwKdAccBLwLHATACAQIMAo8BjwGYAQECLALOAe8B7wHMAZgBFQIjAvcBFQL3AQoCzAGdAS8C1wIBAgUCzAHvAc4BuAEMAtcC7wF6Ae0BDAIBAtcC0AGfAToCfwK2AnoCYQJ6ArYCYQJFAqYCuQJaAr8CVAJFAloCRQJUAqgCigI6AowCnwGMAjoCigKHAjoChwKJAjoCiQLQAToCdgKmAXoCfwKmAbgBfwJ6AqYBnwGNAowCoQK2ApoCowKmAqUCqAKlAqYCqAJUAq0CrQIGAscBpgKvAmECmQKaArQCtAJaApkCYQKSAkUCkgJhAqEClgJFApUCRQKWAloCtgK0ApoCuQJUAloCVAK5AgYCBQIGArkCmQJaApYCtgKhAmEClQJFApICWgK0Ar8CtgJ/ArQCfwK/ArQCrwKjAvcBIwJ6AmECuAHXAn8CrwKmAqMCigKMAo0CBgKtAlQChwKtAokCxwHQAYkCrwL3ASMCrQLHAYkCqAKHAooCpQKoAooChwKoAq0CYQKvAiMCuQLXAgUCjQKlAooCpQKNAqMCfwLXAr8CqAKmAkUCuQK/AtcC4QKQBDwDVgRKAzwD3wNDBEQE3wNEBAED3wOfA0ME3wMBA58DFQN5BEMEQwR5BEQEeQQVAwcDAQNDBJ8DnAQHAxUDkAQVA1YEAQOjBJ0ESgNWBOECowQBA0QEowREBAcDQwQBA50EnASQBAcDRAR5BAcDnAQVA5AEQwRWBBUDowQHA+ECPAOQBFYESgPhAjwDVgRDBJ0E4QIHA5AEnQSjBOYE4QJWBKkEowTPBOYE4QLPBKME0wRWBJ0EVgTTBKYE0gTPBOECnQTmBNMEVgSmBKkE4QKpBNIE2ASmBNME2ATTBOYEqQSmBMkEzwTSBMIEzwTCBOYEqQTJBNIEzATmBMAE2ATmBMwEyQSmBMoE5gTCBL8E0gTJBMIEygTYBMwE2ATKBKYE5gS/BMAEmQZaBVAFqgWsBvsESwaqBfsESwasBqoFTQbnBfsE+wTnBUsGSwbnBU0GgwZLBk0G+wSsBk0GEAV6BksGXwa3BjMFmQYzBXoGXwZaBZkGSwaDBhAFtwasBksGmQZ6BhAFSwYzBbcGgwZNBhAFXwZQBVoFTQasBpkGUAUzBZkGMwVQBV8GMwVLBnoGTQaZBhAFrAa3BtgGXwaZBrIGrAbYBtsGrAbbBpkGXwbaBrcG2Aa3BtwG3Aa3BtoG2gZfBrIGsgaZBtsG5QbSBtMG2AbcBu8G2AbnBtsGsgblBtoGsgbbBucG5QbTBtoG5wbYBu8G3AbaBtMG1AbKBu8G0wbUBu8G0wbvBtwGzAbvBsgG0gbnBswG5QbnBtIG5wblBrIG7wbMBucGyAbvBsoGKgcnByIHJwcqBy8HSAdYB3IHTwdwB4wHcAdPB0wHWAdUB18HWwdfB1QHXwdyB1gHLwfPBycHzwcvB4wHXQdbB6MHVAejB1sHWAepB1QHqQdYB0gHcQdyB4YHcgdxB0gHWwddB0MHWwdwB18HcgdfB3YHawdfB3AHXwdrB3YHjAdwB1sHawdwB0wHgAdyB3YHcgeAB4YHQweMB1sHjAdDB88HKgfNB08HTwcvByoHLwdPB4wHSAe6B6kHzQfPB50HowepB7AHsAesB6MHsAepB7oHXQejB6wHowdUB6kHugdxB4YHugdIB3EHrAewB7gHuge+B7AHQwesB5YHrAdDB10HtAewB74HuAewB7QHuAfPB6wHuAe0B50HugfGB74HlgesB88HzwdDB5YHugeGB8YHuAedB88HIgfNByoHJwfNByIHzQcnB88H1wfbB+wH9QfbB+kH2wf1B+wH4QfeB+cH3gfhB+IH6QfbB94H3gfXB+cH1wfeB9sH1wfsB/cH9AfyB/cH9QfvB+wH9wfvB/QH7wf3B+wH/Qf/B/sH+wf/B/0HAggGCAQIBggCCAQICwgQCA8IDwgQCAsIEwgXCBgIGAgXCBMIIwgbCCEIGwgmCCEILQgjCCEIJggtCCEIKwgjCCwIIwgrCBsIIwgtCCwIJggrCC0IKwgmCBsINggwCDcIQAgwCDYINghCCEAINwhCCDYIMAhACEMIQgg3CEMIMAhDCDcIVghLCEoIUAhLCFYIVQhWCEoIVQhLCFcISwhVCEoIUAhXCEsIVwhQCFYIXghlCGAIagheCGAIYAhsCGoIZQhsCGAIXghqCG0IbAhlCG0IbQhlCF4IgQh1CIYIhAiGCHUIgwiECHUIdQiBCIMIjQiDCIEIgQiGCI0IhAiDCJgIjQiGCJIImAiSCIQIhgiECJIIkwiYCIMIgwiNCJMIkwiNCJ0IjQiSCJ0ImAiTCJ0IpQidCJIIkgiYCKUIpAidCKMImAidCKQIpAilCJgIpQijCJ0IvAjCCKwIwgi7CKwIvAisCL0Iuwi9CKwIwgjHCLsIvQi7CMcIvAi9CMwIvAjMCNUIwgi8CNUIvQjHCMwIwgjTCMcI0wjMCMcI1QjZCMII0wjCCNkI0wjVCMwI2QjcCN0I2QjVCNwI2QjdCN4I2QjeCNMI3AjTCN4I0wjcCNUI6QjhCPQI9Aj2COkI6Qj/COEI/wj0COEI9ggBCekI/wjpCAEJAQn2CAIJ9gj0CAIJ/wgMCfQIDAkCCfQIAgkRCQEJ/wgBCREJEQkXCf8IDAn/CBcJAgkMCREJFwkRCRYJFwkYCQwJGAkRCQwJGAkWCREJLgkeCSAJHgkuCS8JNAkuCSAJOQk0CR4JIAkeCTQJHgkvCTkJPgkuCUcJLgk+CS8JLgk0CUcJOQkvCT4JRQk0CTkJPglFCTkJSwlHCTQJNAlFCUsJRwlFCT4JTglLCU8JSwlOCUcJTwlLCVAJUAlLCUUJTglFCUcJRQlOCVAJVAlbCWEJYwlbCVQJVAlhCWMJZglhCVsJWwljCWgJZglbCWgJaAljCXQJewljCWEJewlhCWYJZgloCXQJewl0CWMJfgl7CWYJdAl+CWYJewmICXQJewmJCYgJewl+CYkJiAl+CXQJigmJCX4Jigl+CYgJvwm8Ca8Jrwm8CcIJwgnWCa8JvwmvCdYJ1gnLCb8JvAm/CcsJwgm8CcsJ1gnCCdUJywnVCcIJ1QnLCdgJywnWCdgJ8gnvCd8J7wn9Cd8J8gnfCf0J7wnyCQcK8gn9CQcKBwoQCu8J/QnvCRAKEAoRCv0JEQoHCv0JBwoPChAKEQoPCgcKMwo+CkkKPgozCkMKSQpDCjMKXQpJCj4KPgpSCl0KPgpDClIKSQpSCkMKSQpdClwKUgpJClwKUgpcCl8KUgpfCl0KcAppCnEKcQppCnYKaQpwCnYKdgqOCnEKjgpwCnEKmAp2CnAKjgqYCnAKjgp2CpcKdgqYCpcKjgqXCpYKlgqYCo4KuAqZCssKpAqnCmULtAqnCrUKtQqnCr8KxAq/CqcKzAq4CssK6Aq/CucKvwraCpkK2gq/CvAKzArLCuAKmQraCssKywq7CuAK4Aq7CuIK2gq7CssK4grlCqQKpArpCqcK6QqkCuUKuwraCu0KpwrrCsQK6wqnCukK5QriCgIL5wq/CsQKCwvoCucKxArrCucK5QoPC+kKDwvlChgLuwoCC+IKAgu7Cu0K6QoKC+sKCgvpCg8LvwroCvAK5woKCwsLCgvnCusKCwsKCxILVAsLCxILCgs/CxIL/QpUC0ELCgsYCz8L/QodCyYLJgsdCx8LJgsfCxgLAgsmCxgL/QomCwILDwsYCwoLQgs5CzULQQs1C/0KHQs3Cx8LHws3CzgLHws5CxgLOQsfCzgLNwsdC/0K/Qo1CzcLEgs/C0ILVAtCC0ELEgtCC1QLOQs/CxgLOAs3CzULOQtCCz8LNQs5CzgLmQq4CrUKtQq/CpkK2grwCu0K8ApUC+0K5QoCCxgLAgvtCv0K7QpUC/0KVAvwCugK6AoLC1QLNQtBC0ILtQq4CrQKXgtjC4QLpwppC2ULtAppC6cKaQu9C3gLaQu0Cr0LoAtlC2kLXguEC5ILzApjC7gKYwvMCoQLeAudC5wLeAuSC6YLkgt4C14LhAvMCpgLhAt0C5IL4AqYC8wKhAuYC3QL4AriCpgLpAqYC+IKmAuaC5sLmguYC6QKmwt0C5gLpAqeC5oLngukCmULZQugC54LeAucC6ALeAugC2kLnQvAC5wLmgueC8QLmgvEC84LdAubC90Lngu/C8QLvwueC6ALpgudC3gLnAu/C6ALvwucC8ALwAvGC78LwAvDC8YLvwvGC84L3Qu2C9MLtgvUC9ML1Au2C84LvwvOC8QL9wvuC/UL3QvqC/YL1AvsC9ML7AvUC+0L7gvUC84L7AvdC9ML3QvsC+oLxgv1C84LrQv2C8MLwwv2C/cL7QvUC+4Lxgv3C/UL9wvGC8ML7gvOC/UL7AvtC+oL9wvtC+4L6gvtC/cLYwteC7gKeAu4Cl4LkgvdC6YLpgvdC60LmwuaC7YLmgvOC7YLtgvdC5sL3QuSC3QLpgutC50LnQutC8ALwAutC8ML6gv3C/YL3Qv2C60LuAq9C7QKvQu4CngL'], man2: [3028, 15720, 'CQAYABUAFQALAAkACwAVABYAEwAJAAsAHwAWABUAHwAVABgAKAAlACkAKAATACUAEwAoAAkAGAAJACgAKQAvACgAGAAvAB8ALwAYACgARQBIAFgARQA7AEYAOwBFADgAOABDADsARQBPAEgATwBFAEYAQwBYAFkAWQBYAF8AWABDADgAWABIAF8ARQBYADgAXwBIAE8ArQBhAHAAYQCtAIUAuwBnAIMAZwC7AHAAhQBqAGEAagCFAH4AcAC7AK0AgwBnAGoAgwBqAH4AgwB+AK8AtQCFAK0AuwCDAK8AmgCnAKQApACFAJoAhQCkAH4ApACvAH4ApwCaAKgAqACaAIUAqACFALUACQG9AOAAvQAJAcwAvQDYAOAAzADXAMIAxgDYAL0A1wDMAAkBwgDYAMYA2ADCAAsBFwHXAAkBwgAXAQsB1wAXAcIA9wDgAAwBAgH3AAABDAHgANgADAEAAfcACwEMAdgACwEAAQwBCQHgAAQB4AACAQQB4AD3AAIBQAEnARgBHAEYAScBIwEnASEBJwEjARwBKwEjATgBIwErAS0BLQEcASMBHAEtATIBPgEzATQBMQEzAT4BOAE3ASsBOQE6ATcBOAE5ATcBMwE5ATQBOQEzAToBPgEcATIBHAE+ARgBPwE+ATQBPgEyATEBPgE/ARgBQwFFAUQBRQFDAUYBVgFJAZQBSwFGAUkBRQFGAUsBSQFWAUsBWQFRAUQBWQFQAVEBRQFZAUQBUwGTASkBKQEqAVMBSQFXAZQBWQEqASkBKQFQAVkBaQGCAVsBWwFeAWkBZQFpAV4BaQFlAWMBbQFlAW4BZQFtAXoBbgFeAXQBXgFuAWUBcQF/AXYBeQF6AW0BewF5AXwBegF5AXsBdgF7AXwBewF2AX8BXgFbAXQBdAGAAXIBgAF0AVsBgAF/AXEBcgGAAXEBgAFbAX8BhwGIAYMBigFWAZQBiwGKAYgBhwGLAYgBlQGGAZEBhgGVAYMBlQGRAZABhwGDAZUBkwFrAWwBawGTAVMBVgGKAYsBawGVAWwBkAFsAZUB7QHpAfAB7wHtAfABpgEsAiACsQEgAiwCtwEJAtEBCQK3AQgC0gELAsABCwLSAQwCAALSAcAB/QHHAbcBxwH9AQMC0QHSAf0B0gEAAvwB1QEDAgACAwLVAccB6QHuAesB7QHuAekB/QH8AQMC/AH9AdIBCgLVAQACBwLVAQoCxwEHAg8CBwLHAdUB0QH9AbcBwAEKAgACCgLAAQsC0QEMAtIBDALRAQkCDwK3AccBtwEPAggC/AEAAgMCDQIPAgcCDQIHAgoCFgIbAq4BFgKuAUYCGAIiAq8BpgEgAh0CHgKoAR8CqAEeArQBtAEeAiACsQG0ASACIgIjAq8BIgIYAh8CHwKoASICrgElAhgCGAKvAa4BUAKvASMCIgJMAiMCTAIiAqgBqAErAkwCKwKoAbQBsQEsAi0CKwK0AbEBsQEtAisCMAItAukCQgIsAqYBLAJCAkMCKwItAjACQwItAiwC6QItAvgCQgKmARsCFgJCAhsCQwL4Ai0CRgKuAa8BrwFQAkYCSQL4AkMC+AJJAv4CSQJDAkICSwJJAkICIwJMAlQCMAJMAisCVAJQAiMCVAJYAlACCQNUAkwCqQLvAacC8AGnAu8BcgJnAtwCdwLFAsQCxQJ3ApECywKHApACkgLHAsgCxwKSAoACvAKAApICkAK5AncCkgKRArgCvAKSArgCvwKVArwClQK/AocCqwKpAqwCqQKrAu8BuAK5Ar8CkAK/ArkClQLGArwCxgKVAskChwLJApUCyQKHAssCvwKQAocCuQKRAncCkQK5ArgCxgKAArwCxwKAAsYCyAKRApICxQKRAsgCdwLLApACywJ3AsQCuAK/ArwCzALGAskC0wJuAtcC0gLTAtcCbwLUAuEC1AJvAt4CZwLYAtwCaQLaAtQC2gJpAnMCcwLcAtoCcgLcAnMC3wLeAm8C1ALeAmkC4QJuAm8CbwIGA98C3gICA2kCAgPeAt8CaQIwAnMCMAJpAgID6AJyAukC0wJvAm4CMAJyAnMCcgIwAukC6AL5AmcCZwL5AtcC+QLSAtcCAAP5AugC+AIAA+kCAAPoAukCBgNvAtMC/gIAA/gC+QIAAwEDAgPfAgkD3wIGAwkDZwJyAugCDAMJAwYDTAICAwkDMAICA0wCEQMtAysDFAMtAxEDGAMRAxYDGAMWAxkDGgMfAxwDHwMaAyADDgMfAyADDgMzAx8DJAMlAyYDJQMkAycDJgNAAykDKwMWAxEDFANIAy0DGQMuAxgDLgMZAzMDMwMOAy4DNAM3AycDNwMlAycDJgMpAz0DJAMmAz0DJAM9Az4DKQMWAysDFgMpA0ADNAMcAzcDHAM0AxoDRQNfAy0DSANFAy0DRQNJA0oDSQNFA0sDSQNMA00DTANJA0sDTgNSA1QDUgNOA1EDUgNDA1QDQwNSA2UDWANZA1oDWwNZA1gDWgNeA3IDSgNfA0UDTQNDA2UDQwNNA0wDZgNbA2gDZgNoA2kDWwNYA2gDWgNvA14DWQNvA1oDbwNZA3ADSgNeA18DXgNKA3IDZgNRA04DUQNmA2kDggN5A5MDgwOiA4YDkwOXA4ID1AOCA5cDmQOMA6MDjAOZA3YDowOGA6IDjAOGA6MD8gOkA6cDzwOuA6oDyQOqA7MDugO4A7kDzwPJA78DvwNQBM8DyQPKA78DqgPJA88D1AODA4IDgwPUA9UDYgQyBKQD3AP1A94D3APfA/UDgwPVA6IDkwN5A+cDrgPaA9gD2gNiBKQD2gOuA1AE7wPJA7MDdgPnA3kD5wN2A5kDzwNQBK4D8gPaA6QDuQOQA5EDugO5A5ED2gPyA9gD3gP1A/8D9wOiA9UDnwORA5ADkQOfA54D/wP1AwAE+QOeA58DngP5A/wD3wPcA+8D7wOzA98DBwQMBCEEDAQQBCUEEQQkBBAEEQQUBCQEIQQMBCUEJAQlBBAEJwQaBAEEGgQnBDEEKQQwBBQEMQQUBBoEMQQpBBQEMgQzBDQEMwQyBGIENgRQBFYEPgRQBDYENgRWBEIEuAO6A0YEUARLBFYESwRQBL8DVgRLBFQEXQQkBF4EJAQUBDAEZQR1BGYEXgQkBDAEBwQhBGwEYgQ+BHQEZgRyBGUE2gNQBD4EVgRUBHIEVgRyBEIEbAQBBAcEbAQnBAEEMwRiBHQERgQeBB8EHgRGBLoDdQRlBIAEMAR5BF4E2gM+BGIEHwQeBCwEdQSABIEEegQsBHwELAR6BC4EcgRmBEIELAQuBB8E9wSJBPQEpQSzBKAEqwSgBKoEqATEBLgEwgTEBKAErQSlBKAEoASrBK0EpQS4BLcEuASlBKgEtwSzBKUEwgSgBLMEqgSgBNYE2ATWBKgEoATEBNYEqASlBMcEqATHBNgExASoBNYErQTHBKUE6AT0BO8E8ATvBPQE4gSJBPcEiQTiBPMEiQTzBBYF8AT0BI8FCgX7BJUFDgWVBfsEoQUSBRMF9AToBPcE6ATiBPcEHAUaBaQFqAUcBaQFIgWVBQ4FIgWoBZUFoQUaBRIFqAUiBRwF8AQTBe8EEwXwBKEFiQSRBfQENwVXBWQFaAVQBTcFRAVkBVcFSAVHBTcFZAVKBTcFaAU3BUcFVwU3BVMFNwVKBUgFVwVYBUQFNwVQBVMFXwVQBWgFdQVEBVgFcQV1BVgFYQVfBWgFYQVoBXEFZAVEBXUFWAVhBXEFhQWPBZEFfwWFBZEFhQWMBY8FjAXwBI8FfwWRBY4FjgWJBBYFiQSOBZEFjwX0BJEFCgWVBZ0FoQWkBRoFogXwBIwF8ASiBaEFIQfgBWgHrAVbByoGWwcSBioGzAW+Bb0FqgYPB70FvgWqBr0F4AWqBr4FqgbgBQ8H4AVEBw8HRAfgBdIF0gXgBTsHvQUPB8wF0gU7B1sHWwfgBSEHbgfMBQ8HbgcPB9IFbgdoB74FDwdEB9IFOwfgBVsHbgfSBawFIQcqBhIGEgZbByEHIQesBSoGzAVuB74FvgVoB+AFrAXSBVsHaAduB7EHrAUhB3QHbgedB7EHrAWdB24HngchB2gHIQeeB3EHaAexB54HIQdxB3QHrAV0B50HlQeUB5MHdAdxB5MHnQeQB7EHdAeTB50HlwexB4oHngexB5cHkwdxB5UHsQeQB4oHlQeeB5cHngeVB3EHnQeTB5QHlAeQB50HZAklCBsI/gcbCCoJFwl1CMYHxgd1CHcJ2wcXCbII2weyCMYHxgeyCBcJTgkXCdsHFwlOCf4HdwnbB8YH2wdwCf4HKgmCCf4HKgklCGQJZAn+B3AJ/gdOCdsHdQiCCXcJggl1CBcJggkXCf4HZAlwCdsH2wd3CWQJGwj+B2QJKgkbCCUIdwmCCaMJKglkCX0JdwmjCaYJdwmmCWQJKgmlCYIJowmCCacJpwmCCaUJpQkqCX0JfQlkCaYJsAmdCZ8JowmnCboJowmyCaYJfQmwCaUJfQmmCbIJsAmfCaUJsgmjCboJpwmlCZ8JugmfCZUJnwm6CacJmQm6CZMJnQmyCZcJsAmyCZ0JsgmwCX0JugmXCbIJlwm6CZkJlQmTCboJxAnPCc0JzQnPCbwJwAm8CSYKwAkmCsIJzwnECcoJLArCCSYKzwnKCdYJHAraCd4JFApXCgYK+glTCj0KUwoGClcK+gkJCgYK+gkPCgkKDwr6CT0KBgoJChsKFAobCt4JGwocCt4JCQocChsKHAoJCtoJGwoUCgYKCQoPCtoJzwkrCjAKvAnPCTAKIAq8CTAKJAomCrwJJAq8CSAKzwnWCSsKZwreCdoJYwreCWcKYwoUCt4JFApjClcKUwpKCj0KUwr6CQYKVQpKClMKDwo9ClUKSgpVCj0KVQpTCmYKZgpjCmcKVQpnCtoJZwpVCmYKZgpTCmMKVwpjClMKVQraCQ8KpAqhCqkKqQqhCp4K4wqeCqEKHwukCqkK2gq+CvcK4wrNCuUKvgrNCuMKywrUCs0K1wrQCtsK2grbCtAK0ArXCtIK1ArdCs0K0ArSCr4KvgraCtAK5QrNCt0KFAu+CuMKvgoUC/cKvgrSCs0K6QoYCx8L5QrpCh8L6QrlCt0KngrlCqkKHwupCuUKngrjCuUKFAsWCwIL9woUCwILCQsBCwIL2goFCwwLDAvbCtoKBQsGCwwLDwsJCwILBgsFC/cK2gr3CgULAgsWCw8LBgv3CgILFgsfCxgLDwsWCxgLFguhCqQKoQoUC+MKFgukCh8LFAuhChYLJAshCyILIgshCyQLKQssCysLLAspCysLOAs0C0ALPAtACzQLQAtCCzgLPgs8C2ILNAtiCzwLSQtMC0sLPAs+C08LUAtACzwLTws+C4ULUAs8C08LQAtLC0wLQAtQC0sLXgtQC08LXgtPC18LhQtfC08LYgtoC3ALcAtsC2ILQgtwC2gLPgtiC2wLYgs0C2gLaAs0CzgLaAs4C0ILdAtyC3ULcAt5C2wLPgt4C4ULPgtsC3gLbAt5C3gLdQtwC3QLeQtwC3ULeQuEC3gLhAuFC3gLiguMC4cLjAuKC4cLjguQC5QLjguUC5ALuAuYC88LmAu4C88L'], woman1: [3328, 18324, 'dADAAF0AaQB6AIEAegBpAMgAdABdAIEAdACHAIoAfwCBAIAAgQB6AIAAdACBAH8AaQCBAF0AdACKAEcAjQBHAIoAdAB/AIcAngDAAHQAwACeAOUAngBHAJoAngB0AEcARwCNANoAaQBdAM0AaQDNAMgAwADWANMAzQDLAMwAzQDMAMcAxwDIAM0AzQDAAMsAwABHANYAwADNAF0A2gDWAEcAwADTAMsARwDAAOUARwDlAJoA6gDrAOwA7ADtAOoA7ADuAO0A7gDvAPAA8ADrAOoA6wDwAPEA9QD6APQA+gD2APQA9gD6APwA9QD2APwA/AD6ABsB/AAFAfUA+gD1AAUBGgEbAfoABQEaAfoAHQH8ABsB/AAdAQUBGgEFAR0BGwEaASoBGwEsAR0BHQEqARoBKgErARsBLAEbASsBKgEdASwBMAE1AUMBMAFNATIBTQE1ATIBQwE1AU0BQwFKATABTQEwAUoBSgFDAVsBTQFbAUMBSgFpAU0BWwFNAWkBWwFoAUoBaQFKAWgBaQFmAVsBWwFmAWgBmgF5AY8BeQGNAY8BmgGNAXkBjwGNAaEBmgGPAacBmgGhAY0BoQGnAY8BpwGuAZoBrgGwAZoBoQGaAbABoQGwAbEBpwGhAbEBsQGuAacB6wCyAewA7ACyAbMB7gDsALMBtAHvAO4A8QC0AesAsgHrALQBsgHJAT4C7gA+AskByAG0Ae4AyAGyAbQByAHJAbIByQHXAe4A7gDUAcgB1AHuANcByQHIAdQB1wHJAdkB1AHZAckB1AHXAegB2QHUAegB1wHZAekB6QHZAeoB6AHXAekB2QHoAeoB6gHxAekB8wHpAfEB8wHoAekB9AHoAfMB9AHqAegB8QHqAfQBEQIZAvUBGQIfAvUB9QEcAhECHAL1AR8CHAIZAhECHAIfAjQCMgIcAjQCHAIyAhkCMgIxAhkCHwIZAjECNAIfAjECMgI5AjECOwIxAjkCOwI0AjECPAI0AjsCPAIyAjQCOQIyAjwC6wA9AuwA7AA9Aj4C7gDsAD4CPwLvAO4A8QA/AusAPQLrAD8CQQJJAkMCSQJBAkQCSwJEAkMCSwJDAkkCSQJfAmkCXwJJAkQCRAJLAl8CaQJoAkkCSwJoAl8CaAJLAkkCawJpAl8CXwJoAmsCaAJpAngCegJpAmsCawJoAngCeQJ4AmkCaQJ6AnkCawJ4AnoCggKYApECmAKCAn0CmwJ9AoACfQKbApgCggKbAoACkQKbAoICkQKYAqkCqQKbApECtwKYApsCmwKpArcCtgKpApgCmAK3ArYCtAK3AqkCtAKpArYCxwLoAt0C3QLbAscC2wLoAscC2wLdAu8C3QLoAvUC2wLvAugC9QLvAt0C/AL1AugC/gL8AugC/gLvAv8C7wL+AugC7wL1Av8C/AL/AvUCAAPrAOwA7AABAwAD7ADuAAED7gDvAAIDAgPrAAAD6wACA/EAAAPtABQDFAMCAwADFgPtAO4AFgPuAAIDJAMUA+0A7QAWAyQDAgMUAxYDJAMWAyIDFgMUAyIDJAMnAxQDJwMiAxQDJwM2AyIDNwMnAyQDJAMiAzcDJwM3AzgDNgM3AyIDJwM4AzYDPwM4AzcDNwNBAz8DQQM3AzYDQgNBAzYDQgM4Az8DQgM2AzgDQwNnA1wDZwNDA20DagNDA1wDQwNqA20DZwNqA1wDbQNqA4IDgANqA2cDagOAA4IDfwOAA2cDZwNtA38DggN/A20DhwOAA38DfwOJA4cDiQOCA4oDiQN/A4IDigOAA4cDigOCA4ADqAOtA40DqAONA7MDrQPCA40DswONA8IDrQOoA8ADwAPCA60DswPAA6gDwgPDA7MDwwPAA7MD5QPrA8YD6wPxA8YDxgPxA+UD6wPlA/sD8QPrA/sD8QP6A+UD+wPlA/oD8QP5A/oD+QPxA/sDDgQPBCkEJgQpBA8EDgQmBA8EJwQmBA4EKQQnBA4ENAQpBCYEJwQyBCYENAQmBDIEMgQnBDUENAQ1BCkENQQnBCkEWwQ3BK0DWwRdBDcEbAStAzcENwRdBGwEYgRbBK0DYgStA2wEYgRdBFsEYgRqBG0EYgRsBGoEbARdBG0EXQRiBG0EbwSlBJAEpgSlBG8EbwSQBKYEpgSQBKMEpQSjBJAEuQS4BMcEuAS5BNEE3QTRBLkEuQTHBN0E0QTHBLgEKQTdBMcExwTRBCkE0QTdBNsE0QTbBN4E3gTdBCkEKQTRBN4E6gT8BCkFKwX1BCQF/wT1BCsFAAXqBPUE/ATqBAAFAAX1BP8EJAX1BOoEDAUHBQAFBwUMBQgFCQUABf8EAAUJBQwF/AQABQcFGAXmBP8ECQX/BOYELAUrBSQFKAUkBeoEJAUoBSwFKAXqBCkFNwUzBTQFMwU3BSwFNQUsBTcFLAU1BSsFLAUoBTMFKwUYBf8EGAUrBTUFRwU/BUYFSwVJBU4FSwVOBUkFRwVGBT8FVwVaBVsFVwVbBVoFYAVcBWIFYAViBVwF0wVnBW0FnwWRBaoHkQWSBaoHnwWTBZQFnwWUBYEFugXLBbEHsgXWBZsHmwewBbIFnge4BacHnge6BbgF1gW6BZ4HugXWBbIFywWyBYIF0gXTBW0FnwWBBYIF1gWFB10HXQeSB5sH1AY4B/wF1Ab8BXcGDgZsBzgHOAdsB/wFbAcOBvwFdwY4B9QGkQf8BQ4GhQcOBpIHXQebB9YFhQf8BZEHDgaFB5EHngeSB3cG1gX8BYUHOAd3BpIH1gV3BvwFdwbWBZ4HkgcOBjgHXQeFB5IHngenB5IHsAWSB6cHmweSB7AFpweRBZ8FsAWnB58FuAWxB5EFsQe4BboFkQWnB7gFkgWRBYwFywW6BbIFggWwBZ8FggWyBbAFhQWMBbEHfgWFBbEHsQfLBX4FkQWxB4wFggV+BcsFkwWfBaoHbQUjCNIFIwhtBcIH0wWaBWcFmgXrB2cFwgfmByQIZwXmB8IHIwjCByQI2gf7CeIH5Af7CdoH0wfkB9oH6wfmB2cFAwr5CeIHAQr5BwsIAwgMCHQI+QnuCfgJCwjuCfkJJQgDCHQI8Al0CAwI+AnwCQwICwglCO4JJQgLCAMITQgYCcgIwAkYCU0IGAnACV4I7gnICPAJXgjWCXQIdAiwCSUIXghNCNYJXgjACU0IyAjuCU0ITQglCNYJ8AnICBgJGAl0CPAJXgh0CBgJJQhNCO4J1gklCLAJsAl0CNYJ+AnuCfAJ+QnaB+IH2gf5CQwI+AkMCPkJAwoBCgsI+QcMCAMI4gfgBwMK4AfiB/sJDAj5B9oHCwj5BwMIAwoLCPkJAQraB/kH1gcDCuAHAQrWB88H2gcBCtMHAwrWBwEKAQrPB9MH5Qf7CeQHQgoJChAKEAoqCkIKKgohCkIKfAoZCiEKMAorChkKIQoqCnwKSgohChkKIQpKCkIKMAozCisKZAoWCjoKFAoWCmQKPwpdCgkKCQo+Cj8KGQorCkoKQgo+CgkKUApOClEKXQpICksKTgpQCjgKPwpICl0KWApbCmIKMAoZCoYKYwpkCjoKSwpQClEKUApLCkgKYgpkCmMKZApiClsKOAowCk4KMwowCjgKlwpwCmkKkwqXCmkKkgqTCmkKEApwCioKcQpyChYKFApxChYKgAqXCnwKfAp1ChkKdQqeCoYKfAoqCoAKdQp8Cp4Kngp8CpcKdQqGChkKiAqGCp4KhgqICokKrQqPCnIKcQqtCnIKkwqSCpUKlwqACnAKSwqiCpUKoQqiCqMKSwqSCl0KjQqhCokKogqhCo0KowqiClEKWwpYCqsKSwqVCpIKgAoqCnAKqwqqClsKrQqsCo8KogpLClEKqwqtCqoKrQqrCqwKXQqSCqkKqQqSCmkKiAqNCokKsAq+CrIKvgqwCr8Kvwq2CroKvgq/CroKwArKCssKygrACsMKsArDCsAKwwqwCrIKtgrJCroKyQrHCssKyQq2CscKywrKCskKDAvTCg0LDQvTCgULDAvZCswKBQsLCw0LFgvmCgMLFQsFC9MK0woMCxILEgsMC+YK5grMCgMLDAvMCuYKFQsWCwYLBgsWCwMLBgsFCxUL5goWCxILFQvTChILHgsjCyALWgtSCyMLIwtSCyALXgtjC1ALVQtiC1ILXgtQCxkLXgsZCx4LYwtVC1ALYgsgC1ILHgslCyMLGQslCx4LYgtVC2MLXgseCyALIAtiC14LgguNC6QLjQueC4sLnguNC3ULdQt0C3wLfAueC3ULbwuLC54LdAt1C4ILjQuCC3ULiwuiC6wLngt8C28LrAukC40LrAuNC4sL0Au7C9QLuwvQC+IL4gvQC7YLuwvyC7wL4gvyC7sL6QvQC+8LvAvUC7sLvAvIC9QLtgvQC+kL1AvIC+sL4gu2C/IL7wvUC+sL1AvvC9ALGgwgDPsLAwz7CyAM+wv3CxoMBgw0DBAM9wv8C0QM/Av/Cz4M9wtEDBoMPgwDDEsMAww+DP8LSwwDDCAMSQwwDBAMNQwGDDoMCwwwDDIMNQw0DAYMUgwQDDQMUgxJDBAMMAwLDBAMBgwyDDoMMgwGDAsMUAxSDDQMRAw/DEkMUAw0DEcMIAw1DEsMMgw/DD4MPwwyDDAMIAxHDDUMRww0DDUMSww1DDoMSww6DDIMMgw+DEsMMAxJDD8MUgxEDEkMGgxQDEcMUgxQDEQM/As+DD8MPwxEDPwLIAwaDEcMGgxEDFAMYwx6DFsMVgxbDHoMnQxWDHkMVgydDFUMXwxdDJ8MeQxWDHoMXQxVDJ0MnwxjDF8MYwyfDKsMegxjDKcMYwyrDKcMZgxzDJQMkAylDHAMcwxwDKUMawySDJAMmgxmDJQMpQyhDHMMlAxzDKEMawyQDHAMZgySDGsMkgxmDJoMoQyyDJQMpwyUDLIMnwyqDKsMpQyyDKEMqgynDKsMkgydDJAMnQySDJ8MpwyaDJQMqgyaDKcMqgySDJoMnwySDKoMpQyQDJ0MsgylDHkMegynDLIMpQydDHkMnwxdDJ0MegyyDHkMuQy1DLYMuQy2DLoMuwy1DLkMugzlDLkMuwy5DL4MwAzBDMIMwQzADMMMyAzCDNkMwgzIDMAM2QzNDMgMtgzRDNAMtQzVDNYM1Qy1DNcM2AzQDNkM2gzRDLYMtQzWDNoM3QzYDNkM3QzZDMIM2gzEDMcMxAzaDNYM3AzCDMEM3QzCDNwMygzaDMcM2gzKDNEMzQzZDNAMzgzWDNUM1gzODMQM0AzKDM0M0QzKDNAM3Qy6DNgM2Ay2DNAMtgzYDLoM3Ay6DN0MuwzXDLUMtgy1DNoM5AzlDOYM5QzkDOEM5wzlDOEM5gzlDLoM5wy+DOUMuwy+DOcM6AzBDMMMwQzoDOkM7gzpDOgM6QzuDPsM8gz7DO4M9gzhDPQM1Qz4DPkM+AzVDNcM5Az7DPQM9gz8DOEM+Qz4DPwM5Az+DPsM/gzpDPsM/AzsDOoM6gz5DPwM3AzBDOkM/gzcDOkM8Az8DPYM/AzwDOwM8gz0DPsMzgz5DOoM+QzODNUM9AzyDPAM9gz0DPAM/gzkDOYM9AzhDOQM5gzcDP4M3AzmDLoM1wznDPgM5wzXDLsM4Qz8DPgM+AznDOEM'], woman2: [3396, 19272, 'KwARACkAKQBxAHkAEQBxACkAiwALAAwAGQA6ADQAGQA0ABEANABxABEAcQA0ADgAfQA6ABkAOgB9ADwATwBIACsASABPAFMASAA/ACsAPwBaABkAGQARACsATwAOAFMAmwBlAOgAZQCbAAsAiwArACkAKwCLAGkAGQArAD8AKQCPAGUAeQB9AFoAfQA4ADwAOAB9AHEAeQBxAH0AfQAZAFoA+gCPAHkAZQCLACkAiwBlAAsAKwBpAE8AaQACAE8ATwAFAA4AaQCLAAwAeQCPACkAAgBpAAwAAgAFAE8AiABaAD8ArgDsALkAtQDAAK4AyQCmAMYArgDGAKYAxgCuAMAA8wDAALUAwADzAMMA/QCmAMkA0wDYAOwAPwBIANMA0wBIANgA2ABIAFMA7ACuANMAUwDsANgA8wC1AI8ArgCmANMA6ACPALUA4ADzAPoA4ACmAP0AwwD9AMkA/QDDAPMAjwD6APMAjwDoAGUA8wDgAP0A4ACIAKYAnACbAOgAtQDmAOgA7ACYAJMApgA/ANMADgDsAFMA7AAOAJgAuQCTAJwA5gC5AJwArgDmALUAuQDmAK4AkwC5AOwAiAA/AKYA6ADmAJwAJQELASIBJQE4AwsBIAE/A0oDPwMgAQsBIgELASABLgHcApYBogKWAXcBTQGnAisCdwErAqcCKwJ3AZACkALFAlMBdwHFApACkAJNASsCvAJTAXcBlgGiAi4B3AJTAbwCdwHcArwCUwHFAncBLgGQAlMBLgFTAdwCogJ3AacCkAIuAfgCkAL4Ak0BdwGWAdwCTQH4AqcCpwIdA6ICHQOnAvgC+AIuAQYDMAMdA/gCogIGAy4BKQM2AzADJwE1Ay0DJwMwAzYDBgOiAi0D+AIpAzADLQOiAh0DBgMpA/gCJwMtAx0DHQMwAycDKAMpAwYDBgMtAygDNQMyAykDKAMtAzUDNQMpAygDMgM2AykDNgMtAycDLQM2AycBOAMlAUwDTAM/AzgDPwNMA0oDewO3BBgEewMYBLkEtwTuBIwD7gS3BHsD7gR7A4wDewMQBYwDHgXcBFMDEAV7A1MDUwOMAxAFIgW5BBgEuQQiBSAFuQQgBXsDIgUYBLcEtwSiAyIFjAOiA7cEUwN7AyAF3ASiA1MDogPcBB4FUwOiA4wDIgWiAx4FHgVFBSIFIAUuBVMDIgVYBSAFWAUiBUUFLgVOBR4FUwMuBR4FXgVbBVgFXQVQBVsFUAVdBU4FTgVdBU8DTwVeBVgFUAUgBVgFHgVOBUUFUAUuBSAFTgVPBUUFLgVQBU4FTwVYBUUFTgVPA08FWAVbBVAFTwNeBU8FZwVwBXoFfQVrBWcFawWBBXcFcAV3BXoFdwVwBWsFZwV6BX0FawV9BYEFlQWMBZ8FjwWVBZwFjwWjBYwFjwWcBacFnAWVBZ8FjAWjBZ8FowWPBacFqgXMBcoFygUTBqoF5wULBvwF/AXMBaoF8QX8BaoF/AXxBecFuQXxBaoFzAUDBr4FAwbMBfwFuQW+BQMGEwa3BbkFvgXHBcwFxwXKBcwFygXHBbcFtwUTBsoFuQULBvEF/AULBgMG8QULBucFEwa5BaoFAwYLBrkFPQYbBjoGfQZXBm0GYgYbBj0GYgY9Bm0GVwZiBm0GggYbBmIGLgZ9BnkGPQZ5Bm0GKwaCBi4GGwYoBjoGKAYbBisGOgY4Bj0GOAY6BigGKwYbBoIGfQaCBmIGfQZtBnkGOAZ5Bj0GYgZXBn0GOAYuBnkGggZ9Bi4GFgfMBtwGzAYWBx4H3AbvBvIGrwbcBvIG5wbpBugG6QbnBswG6QbiBugG4gbpBtcG3AbMBucG9QavBvIG3AbnBu8GBAfcBq8G3AYEB08HBAevBlEHrwb1Bj4HHgfpBswG6QYeBzUH6QY1By8H1wbpBi8HHgc+BzsHHgcWBz4HNQczBzQHNQc0By8HNQceBzMHFgevBj4HHgc7BzMHUQcWB08HrwYWB1EH3AZPBxYHUwdtB2sHbgdtB1MHUwdrB24HfQduB2sHawdtB30Hbgd9B4gHbQeGB30HhgdtB24HbgeIB4YHiQeIB30HfQeGB4kHlQeJB4YHhgeIB5UHiAeJB5QHlAeJB5UHlAeTB4gHkweVB4gHmgesB7QHtAevB5oHygesB5oHmgevB8oHxAe0B6wHrAfKB8QHyQfKB68Hrwe0B8kHtAfEB8kHyQfEB9kHxAfKB9kHygfaB9kHygfbB9oH2wfKB8kH2QfbB8kH7wfxB90H9AfvB90H3QfxB/QHAwjxB+8HAwjvB/QH8QcDCBAIBAgDCPQH9AcQCAQIEAj0B/EHEQgQCAMIAwgTCBEIEwgDCAQIEAgTCAQIIAgTCBAIEAgRCB4IHwgRCBMIEQgfCB4IEwggCB8IIAgQCB4IQAgnCDEIJwhLCDEIMQhLCEAIJwhMCEsIJwhACEwITQhMCEAIQAhLCE0IXghwCHgIcAheCG0IXgh4CG0IeghwCG0IbQh4CHoIdwh4CHAIdwhwCHoIhAiXCIIIlgiCCJcIhAiCCK0IrQiXCIQIlgitCIIIrwiWCJcIlgivCK4IlwitCK8IrAitCJYIrgisCJYIvgitCKwIrAiuCL4IrQi+CL0IvwiuCK8Irgi/CL4IvwivCK0IvQi/CK0I1gjHCNIIxwjWCNwI5wjSCMcIxwjcCOcI1gjSCPYI9gjcCNYI9AjnCNwI3Aj2CPQI9wj2CNII5wj3CNII5wj0CPcIAQn3CAIJ9wgBCfYIAgn3CAMJ9wj0CAMJAQn0CPYI9AgBCQMJCgkYCRcJIQkYCQoJJwkKCRcJJwkhCQoJMgknCRcJLAkXCRgJFwksCTIJLAkYCSEJLAkhCScJJwkyCTkJOAkyCSwJOQk4CSwJJwk5CSwJSAk5CTIJMgk4CUgJOQlICUcJOAk5CUkJOQlHCUkJSQlICTgJUglZCWsJbglZCVIJawluCVIJcQlrCVkJWQluCXEJfwlxCX0JawlxCX8JfglxCW4Jawl+CW4JfglrCX8JcQl+CX0Jfwl9CY0JjQl+CY4JfgmNCX0Jfgl/CY4JfwmNCYwJjgl/CYwJpwm0CZIJkgm0CagJqAmnCZIJqAm0CbUJwAm0CacJpwnDCcAJtQmnCagJpwm1CcMJwAm1CbQJtQnACcUJwwm1CcUJwAnDCdIJxQnACdEJ0wnSCcMJ0wnFCdEJwwnFCdMJ0gnRCcAJ7QngCdcJ9QntCdcJ1wngCfUJ8wn1CeAJ4An0CfMJ4AntCfQJ7Qn1CfQJCwr0CfUJ9AkLCgkKAwr1CfMJ9QkDCgsKAwr0CQgK8wn0CQMKCAr0CQkKAwoICgsKFQoJCgsKFwoLCggKCAoJChcKCQoVChYKFQoLChcKFgoXCgkKJAovCjEKQAovCiQKJAoxCkAKOgoxCi8KLwpACjoKQQpACjEKMQo6CkEKOgpOClEKTAo6CkAKOgpMCk4KQQpMCkAKQQo6ClEKTApBClEKUQpOCloKWwpaCk4KTApbCk4KTApcClsKTApRClwKUQpaClwKXwptCmwKfgptCl8KXwpsCn4KfQpsCm0KbQp+Cn0KbAp9CnsKewp+CmwKewqLCpYKewp9CosKlgp+CnsKfQp+CpYKkQqLCn0KlgqRCn0KlgqLCp8KoAqfCosKkQqgCosKkQqhCqAKkQqWCqEKlgqfCqEKsQq3CqQKvAqxCqQKvAqkCrcKsQq8CsUKtwqxCsUK1wq8CrcKvArXCtoKtwrFCtcKvArQCsUK2grQCrwK0ArXCsUK5ArXCtAK5QrkCtAK5QrQCtoK5AraCtcK2grmCuUK2grkCuYKAQvxCvYK8QoOC/YK8QoBCw4LGQsOCwELAQsfCxkLHwsBC/YKDgsfC/YKHQsfCw4LDgsZCx0LKQsdCxkLKQsZCx8LHQspCyoLHQssCx8LLAsdCyoLKQsfCywLQgtNCzILQgsyC0sLMgtNC0sLSwtPC0ILTQtCC08LTwtLC1gLWAtLC00LTwtXC1YLWAtXC08LTQtWC1gLVgtNC08LeguQC2ELkAt6C2sLegt7C2sLdwtrC3sLawt3C2ULZQt3C2cLhwuCC3sLgguHC4MLhAt7C3oLewuEC4cLdwt7C4ILYQuQC7ALYQuEC3oLpguQC2sLpgugC6cLowunC6ALpgtrC6ALawtlC6ALoAtnC6MLoAtlC2cLsguuC68LrguyC6cLsAunC7ILpwuwC6YLpwujC64LkAumC7ALvgvCC8ELwgu+C8ELxgvNC84LxgvOC80L1gvYC9QL2AvWC9QL2wvdC98L3wvdC9sL9gv3C/sLAAz3C/YLFgwaDBwMGAwaDBYM9gtzDAAMhAwdDJEMkgyRDB0MPAySDB0MHwyZDJcMIAyZDB8MPAwIDJIMPQwdDIQMigw7DIMMOwyKDCQMJQyZDCAMOwyEDIMMPQyEDDsMHwyXDAgMmQwkDIoMJAyZDCUMJQwsDCQMLAwfDF0MLAwgDB8MWwwfDAgMCAw8DFsMHQw9DD4MPgw8DB0M9Qw+DPQMRQw9DDsMOwxUDEUM+Az0DD4MPgxFDPgMRQw+DD0M+AxFDFIMVAw7DCQMVAxTDEUMUwxSDEUMLAxUDCQMLAwlDCAMGAxUDCwMUgxTDAYNPgxbDDwMLAxdDBoMWwxdDB8MLAwaDBgMFgwGDVMMXQwcDBoMHAxdDFsMHAxbDAkN9QxbDD4MGAxTDFQMFgxTDBgM9gt2DHgMcwx4DIAMgAz3C3MMfgz7C/cL9wuNDJcMjQz3C4AMlwx+DPcLcwz3CwAM9guLDHYMiwz2C/sL+wt+DIsMeAxzDPYLmAx+DJcMigyDDIsMmAyLDH4MeAyDDIQMgwx4DHYMjQyADJIMkQySDIAMkQyADHgMeAyEDJEMdgyLDIMMmAyKDIsMmAyZDIoMmQyYDJcMkgwIDI0MCAyXDI0MrQyyDK4MuAytDK4M0AwWDBwMFgzQDM8MzQzPDOMMzwzNDBYMHQ2tDLgMLw07DdIMOw3LDNIM0gzLDPUM1Ay+DNUM9QzLDNYM0gzwDC8NNA3uDNkM7gw0DS0NugzVDL4M1Qy6DNoMLw3uDC0N7gwvDfAMvgzWDMsM1gy+DNQMugzZDNoM2Qy6DDQNBg0WDM0M4wzaDNkM6gzUDNUM1AwIDdYMCA3UDOoM9QzWDAgN8AzSDPQM9Qz0DNIM/QzuDPAM/AzuDP0M+AzwDPQM/QzwDPgM/Qz4DFIM/AzZDO4M/AwBDQQNAQ38DP0MUgwBDf0MAQ1SDAYN/AzjDNkM4wz8DAQN2gzjDNUM6gzVDOMMzQwBDQYNAQ3NDAQN4wwEDc0MCA3qDAkNCQ3qDM8M4wzPDOoM0AwJDc8M0AwcDAkNCA0JDVsM9QwIDVsMHQ08DSoNrQwiDSANIg0dDSoNPA0dDa4MKA2uDLIMNg2uDEINNg08Da4MQg2uDCgNrgwdDbgMrQwgDbIMOQ2yDCANKA2yDDkNHQ0iDa0MOQ1CDSgNQg05DTQNPA3LDDsNIg0tDSANLQ0iDS8Nyww8DTYNOw0qDTwNOw0iDSoNLw0iDTsNOQ0gDTQNNA0gDS0NQg00DboMNg1CDb4MvgxCDboMvgzLDDYN'] };   // FAR859-TABLE (tools/bake-859-far.js writes this line)
  var C = { MODELS: ['man1', 'man2', 'woman1', 'woman2'], HEIGHT: 1.9, VIEW: 170, NEAR: 26, CAP_NEAR: 8, CAP_FAR: 36, MAX_NEAR: 8, MAX_ALL: 48, REFRESH: 0.25,
    CELL: 64, SHOW: 2.5, HIDE: 4, TEX_W: 2048, LAYER: 7, GROW: 0.6, BAKE_DELAY: 1500, BAKE_GAP: 250 };
  var CLIPS = [['idle', 12], ['walk', 16], ['wave', 16], ['interact', 16]];   // baked frames per clip; the two sitting poses (the ground, a bench) are a frame each, posed from the bones, with 8 more each for a wave from the seat
  /* 854: the townsfolk give way (see854): the same rules as world-life790.js's walkers (its C.WAY). LAT a step aside for someone walking, STILL round someone
     standing (m), the rest as there. ON false is the plant: none of it (and the chains, the door walkers and the meeting as before 854). DRAFT. */
  var W854 = { ON: true, T: 3, CLEAR: 0.9, LAT: 0.9, STILL: 1.3, SLOW: 0.25, LAT_V: 0.9, WAIT: 3, LEVEL: 2 };   // LEVEL: as world-life790.js's, a figure's height (another level: not in its way)
  var X = null;
  var st = { inited: false, enabled: true, ready: false, baking: false, bakeErr: null, bakeMs: 0, models: [], root: null, meshes: [], uTime: { value: 0 }, places: [], byId: {},
    set: [], setById: new Map(), born: new Map(), rt: new Map(), refreshT: 0, ms: [], msMax: 0, programsInit: null, programsAfter: null, fault: null, talks: 0, target: null,
    featHooked: false, featPoll: 0, featTiles: 0, featFault: null, activeIds: [], lastActive: '', mats: [], ph859: null, freed859: 0, lost859: 0, redo859: false };

  /* ---------- seeds: the same place id gives the same people, on every visit and every phone ---------- */
  function hash(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function rgb(hex) { return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }

  /* ---------- who they are (DRAFT, Marth's pen): skin tones, clothes, names, lines ---------- */
  var SKIN_LOCAL = [0x2e1a12, 0x3b2219, 0x4a2c1e, 0x5a3624, 0x6b412b, 0x7d4e33, 0x8f5d3d];
  var SKIN_ALL = [0x3b2219, 0x5a3624, 0x7d4e33, 0x9a6a48, 0xb5835e, 0xcf9f7a, 0xe2b996, 0xf0cfb2];
  var TOPS = [0xf2c94c, 0x2d9cdb, 0xeb5757, 0x27ae60, 0xf7f7f2, 0xf2994a, 0x9b51e0, 0x56ccf2, 0x1d1d1f, 0xff8fab, 0x00a86b, 0xffd23f];
  var BOTS = [0x34508a, 0x2a3f6b, 0xc2b280, 0x222225, 0xeeeeea, 0x6b4f3a, 0x37474f, 0x8d6e63];
  var SWIM = [0x0077b6, 0xe63946, 0xffb703, 0x2a9d8f, 0x1d1d1f, 0xf72585];
  var GUIDE_TOP = 0x0fa3a3, GUIDE_BOT = 0x1d3557;   // DRAFT: the guides wear one colour so she can tell them apart
  var NAMES_JM = ['Andre', 'Marcia', 'Devon', 'Kerry-Ann', 'Omar', 'Shanice', 'Winston', 'Claudette', 'Delroy', 'Tanisha', 'Ricardo', 'Simone', 'Garfield', 'Nadine', 'Lloyd', 'Camille', 'Kemar', 'Petal', 'Junior', 'Annette'];
  var NAMES_VISIT = ['Sam', 'Maria', 'Tom', 'Aiko', 'Lucas', 'Priya', 'Hannah', 'Diego', 'Emma', 'Noah', 'Chloe', 'Kwame', 'Ines', 'Ben'];
  var NAMES_GT = ['Ana', 'José', 'María', 'Luis', 'Carmen', 'Diego', 'Rosa', 'Miguel', 'Lucía', 'Pedro'];
  var NAMES_US = ['Jake', 'Megan', 'Tyler', 'Ashley', 'Ryan', 'Lauren', 'Kevin', 'Brooke'];
  var ROLE = {   // title, emoji (before the Crow's lesson the line is music, as the island's bubbles are), lines (DRAFT)
    guide: ['a guide', '🧗', ['Hold the hand in front of you. We climb together.', 'Slow is fast on these rocks. Put your feet where mine were.', 'A cardinal at the falls! You must have flown a long way.']],
    climber: ['a climber', '💦', ['Don\'t let go! Well... you can let go. You have wings.', 'It\'s colder than it looks!', 'Halfway up, I think. Maybe a third.']],
    bather: ['a bather', '💦', ['Cold river on top, warm sea at the bottom. I sit in the middle.', 'Sit on the warm rocks with me a while.', 'Oh! Did I splash you? Sorry, little one.']],
    vendor: ['a vendor', '🥥', ['Coconut water, fresh today! You would need a very small straw.', 'Everything on this table is carved by hand. Mostly by my cousin.', 'Morning, little bird. You are my first customer.']],
    beach: ['on the beach', '☀️', ['Sea in front, mountains behind. That is Jamaica, really.', 'I watched you fly in from the sea.', 'Best spot on the whole beach, right here.']],
    swimmer: ['a swimmer', '🌊', ['The sea is warm. The falls are not. Ask me how I know.', 'Mind the waves, they come in threes.', 'I can see fish down there. Can you?']],
    walker: ['out walking', '👋', ['Sea breeze is up today. Good day for wings.', 'I walk this way every morning. I have never met a bird who talks back.', 'Mind the cars on the main road.']],
    local: ['who lives here', '👋', ['Welcome! First time here?', 'You look like you are looking for someone.', 'Ackee and saltfish at the corner shop. Best on the island. Every shop says so.']]
  };
  var AR830 = ['Omar', 'Layla', 'Youssef', 'Fatima', 'Karim', 'Nour', 'Ahmed', 'Mariam', 'Hassan', 'Salma', 'Khalid', 'Huda'];
  var NAMES830 = { gulf: AR830, gulf_city: AR830.concat(['Priya', 'Arjun', 'Maria', 'Jose']), egypt: AR830, sudan: AR830, levant: AR830, iraq: AR830, libya: AR830, maghreb: AR830.concat(['Amine', 'Imane']), amazigh: ['Idir', 'Tafsut', 'Massinissa', 'Dihya', 'Amastan', 'Tiziri', 'Yuba', 'Thiziri'], tuareg: ['Amastan', 'Tinariwen', 'Akli', 'Tadla', 'Ibrahim', 'Fadimata'],
    turkey: ['Emre', 'Elif', 'Mehmet', 'Zeynep', 'Can', 'Ayse', 'Burak', 'Defne'], iran: ['Reza', 'Shirin', 'Dariush', 'Leila', 'Kian', 'Parisa', 'Arash', 'Niloufar'], kurd: ['Rojhat', 'Berivan', 'Azad', 'Hevi', 'Serdar', 'Ronahi', 'Dilan', 'Baran'] };   /* 830 (DRAFT, Marth's pen) */
  var LINES_GT = ['¡Buenos días, pajarito! Welcome to Antigua.', 'Agua is quiet today. Fuego is smoking, but Fuego always smokes.', 'The yellow arch was built so the nuns could cross the street unseen.'];
  var LINES_US = ['So clear you could spot a dinner plate twenty metres down. Scientists check.', 'Careful, the air is thin up here.', 'Are you lost? Tahoe is a long way from the sea.'];

  /* ---------- 1. the bake: a model's clips into a vertex-animation texture ---------- */
  var HF = (function () { var f = new Float32Array(1), u = new Int32Array(f.buffer); return function (v) {   // three's DataUtils.toHalfFloat (MIT), line for line
    f[0] = v; var x = u[0], bits = (x >> 16) & 0x8000, m = (x >> 12) & 0x07ff, e = (x >> 23) & 0xff;
    if (e < 103) return bits; if (e > 142) { bits |= 0x7c00; bits |= ((e === 255) ? 0 : 1) && (x & 0x007fffff); return bits; }
    if (e < 113) { m |= 0x0800; bits |= (m >> (114 - e)) + ((m >> (113 - e)) & 1); return bits; }
    bits |= ((e - 112) << 10) | (m >> 1); bits += m & 1; return bits; }; })();

  /* 859 (the room for a bigger city): the page needs a baked picture only until the graphics card has it. three calls onUpdate as soon as it is sent (the line is world712-photo.js's atlas,
     borrowed); then the page lets its own copy go. These two are functions of the MODULE on purpose: one made inside bakeBody would hold that bake's working arrays (twice the picture) for good.
     A context the phone takes back takes the card's copy with it: the people step away, and are baked again when it comes back (world-features.js's 843 builds its city again the same way) */
  function free859() { var d = this.image.data; if (!d) return; st.freed859 += d.byteLength; this.image.data = null; }
  function lost859() { st.lost859++; st.ready = false; if (st.baking) st.redo859 = true;
    st.models.forEach(function (b, m) { if (!b) return; b.tex.dispose(); var u = st.mats[m].userData.u724; u.uVat724.value = st.ph859; u.uVat724I.value.set(1, 1, 1); }); }

  function bakeBody(THREE, m, name) {
    var g = m.g, meshes = []; g.updateMatrixWorld(true);
    m.body.traverse(function (o) { if (o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.skinIndex) meshes.push(o); });
    if (!meshes.length) throw new Error('no skinned mesh in ' + name);
    var V = 0, I = 0, k, i; for (k = 0; k < meshes.length; k++) { var G0 = meshes[k].geometry; V += G0.attributes.position.count; I += G0.index ? G0.index.count : G0.attributes.position.count; }
    var rest = new Float32Array(V * 3), col = new Float32Array(V * 3), aV = new Float32Array(V * 3), idx = new (V > 65535 ? Uint32Array : Uint16Array)(I), names = new Array(V), v3 = new THREE.Vector3(), parts = [], vo = 0, io = 0;
    for (k = 0; k < meshes.length; k++) {
      var s = meshes[k], G = s.geometry, P = G.attributes.position, n = P.count, CA = G.attributes.color, R = s.userData.ranges || {}, bit = /head/i.test(s.name) ? 1 : /body/i.test(s.name) ? 2 : /feet/i.test(s.name) ? 8 : 4;   // the part: head 1, body 2, legs 4, feet 8 (two of the four files give their trousers no name)
      for (i = 0; i < n; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(s.matrixWorld); rest[(vo + i) * 3] = v3.x; rest[(vo + i) * 3 + 1] = v3.y; rest[(vo + i) * 3 + 2] = v3.z;
        col[(vo + i) * 3] = CA ? CA.getX(i) : 1; col[(vo + i) * 3 + 1] = CA ? CA.getY(i) : 1; col[(vo + i) * 3 + 2] = CA ? CA.getZ(i) : 1; aV[(vo + i) * 3] = vo + i; aV[(vo + i) * 3 + 2] = bit; names[vo + i] = ''; }
      for (var nm in R) for (var q = 0; q < R[nm].length; q++) for (i = R[nm][q][0]; i < R[nm][q][0] + R[nm][q][1]; i++) names[vo + i] = nm;
      if (G.index) for (i = 0; i < G.index.count; i++) idx[io + i] = G.index.getX(i) + vo; else for (i = 0; i < n; i++) idx[io + i] = vo + i;
      parts.push({ s: s, vo: vo, n: n, A: new Float32Array(s.skeleton.bones.length * 16) }); vo += n; io += G.index ? G.index.count : n;
    }
    /* the class each vertex is painted by, from its part and its material's name: 1 skin, 5 skin (darker), 2 top, 3 bottom, 6 bottom (its pockets, darker), 4 hair (or the scarf over it), 7 shoes, 0 kept as made (eyes, brows, soles, a
       builder's helmet and vest, a belt). 859: it went by HEIGHT before, and by /brow/, which reads "LightBrown" as a brow: a T-shirt and a pair of jeans that never changed on any man1 in any town, orange trousers on every woman2, vests in every colour */
    for (i = 0; i < V; i++) { var mt = (names[i] || '').toLowerCase(), pb = aV[i * 3 + 2];
      aV[i * 3 + 1] = /skin.?dark/.test(mt) ? 5 : /skin/.test(mt) ? 1 : pb === 1 ? (/^hair|^red$/.test(mt) ? 4 : 0) : pb === 2 ? (/yellow|vest|gold/.test(mt) ? 0 : 2) : pb === 4 ? (mt === 'brown2' ? 6 : 3) : /white|black/.test(mt) ? 0 : 7; }
    /* the frames: every clip sampled through the model's own mixer, skinned on the CPU exactly as r128's shader skins (bindMatrixInverse . sum(w . bone . boneInverse) . bindMatrix) */
    var acts = m.actions || {}, list = CLIPS.filter(function (c) { return !!acts[c[0]]; }), WV = acts.wave ? 8 : 0, F = 2 + 2 * WV, clips = {};
    list.forEach(function (c) { F += c[1]; });
    var texels = F * 2 * V, W = C.TEX_W, rows = Math.ceil(texels / W), out = new Float32Array(rows * W * 4), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), frame = 0;
    function capture(f) {
      g.updateMatrixWorld(true); var base = f * 2 * V;
      for (var p = 0; p < parts.length; p++) {
        var pt = parts[p], s = pt.s, sk = s.skeleton, A = pt.A, b;
        for (b = 0; b < sk.bones.length; b++) { M1.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); M2.multiplyMatrices(s.matrixWorld, s.bindMatrixInverse).multiply(M1).multiply(s.bindMatrix); A.set(M2.elements, b * 16); }
        var Gp = s.geometry.attributes, PP = Gp.position, NN = Gp.normal, SI = Gp.skinIndex, SW = Gp.skinWeight;
        for (var j = 0; j < pt.n; j++) {
          var px = PP.getX(j), py = PP.getY(j), pz = PP.getZ(j), nx = NN ? NN.getX(j) : 0, ny = NN ? NN.getY(j) : 1, nz = NN ? NN.getZ(j) : 0, ox = 0, oy = 0, oz = 0, qx = 0, qy = 0, qz = 0;
          var ws = [SW.getX(j), SW.getY(j), SW.getZ(j), SW.getW(j)], bs = [SI.getX(j), SI.getY(j), SI.getZ(j), SI.getW(j)];
          for (var c = 0; c < 4; c++) { var w = ws[c]; if (!w) continue; var o = bs[c] * 16;
            ox += w * (A[o] * px + A[o + 4] * py + A[o + 8] * pz + A[o + 12]); oy += w * (A[o + 1] * px + A[o + 5] * py + A[o + 9] * pz + A[o + 13]); oz += w * (A[o + 2] * px + A[o + 6] * py + A[o + 10] * pz + A[o + 14]);
            qx += w * (A[o] * nx + A[o + 4] * ny + A[o + 8] * nz); qy += w * (A[o + 1] * nx + A[o + 5] * ny + A[o + 9] * nz); qz += w * (A[o + 2] * nx + A[o + 6] * ny + A[o + 10] * nz); }
          var ql = Math.hypot(qx, qy, qz) || 1, t = (base + pt.vo + j) * 4, tn = (base + V + pt.vo + j) * 4;
          out[t] = ox; out[t + 1] = oy; out[t + 2] = oz; out[t + 3] = 1; out[tn] = qx / ql; out[tn + 1] = qy / ql; out[tn + 2] = qz / ql; out[tn + 3] = 0; }
      }
    }
    function minYOf(f) { var base = f * 2 * V, mn = 1e9; for (var j = 0; j < V; j++) mn = Math.min(mn, out[(base + j) * 4 + 1]); return mn; }
    var bones = []; m.body.traverse(function (o) { if (o.isBone) bones.push(o); });
    var findB = function (re) { return bones.filter(function (b) { return re.test(b.name); }); }, wp = function (b) { return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); };
    var foot = findB(/foot|ankle/i)[0] || null, stride = 0, minStand = 1e9, maxStand = -1e9;
    for (var ci = 0; ci < list.length; ci++) {
      var nmC = list[ci][0], nf = list[ci][1], a = acts[nmC], dur = a.getClip().duration || 1, zs = [];
      m.mixer.stopAllAction(); a.reset(); a.setEffectiveWeight(1); a.play();
      clips[nmC] = { f0: frame, n: nf, fps: nf / dur, dur: dur };
      for (i = 0; i < nf; i++) { a.time = i * dur / nf; m.mixer.update(0); capture(frame); var mn = minYOf(frame); minStand = Math.min(minStand, mn); maxStand = Math.max(maxStand, mn); if (foot) zs.push(wp(foot).z); frame++; }
      if (nmC === 'walk' && zs.length) stride = Math.max.apply(null, zs) - Math.min.apply(null, zs);
      if (nmC === 'idle') clips.idle0 = clips.idle;
    }
    /* the sit pose (no clip has one). 859: these models' feet hang from the ROOT, not from the legs (their own clips place them), so the pose before this one, which only swung the
       thighs and the knees, left every foot standing where it was: the body stayed at standing height and the shoes drew out into stilts (seen Dec 15 2026). Now the body is set down to
       the ground, and each leg is worked out from its hip to a foot flat on the ground in front of it, by the leg's own two lengths: they sit with their knees up. The same for a seat
       0.45 m high (the city's benches), the thighs level. The model faces +z. A rig whose feet do hang from the legs works too (a foot is put where it belongs either way) */
    var sat = false, ia = acts.idle, ups = findB(/upper.?leg|thigh/i), qa = new THREE.Quaternion(), qp = new THREE.Quaternion(), legs = [], arms = [];
    if (ia) { m.mixer.stopAllAction(); ia.reset(); ia.play(); ia.time = 0; m.mixer.update(0); g.updateMatrixWorld(true); }
    ups.forEach(function (u) { var sd = /[lr]$/i.exec(u.name), low = null; u.traverse(function (o) { if (!low && o.isBone && o !== u && /lower.?leg|shin|calf|knee/i.test(o.name)) low = o; });
      var ft = findB(/^foot|ankle/i).filter(function (b) { var e = /[lr]$/i.exec(b.name); return sd && e && e[0].toLowerCase() === sd[0].toLowerCase(); })[0]; if (!low || !ft) return;
      var h = wp(u), kn = wp(low), an = wp(ft); legs.push({ u: u, low: low, ft: ft, a: h.distanceTo(kn), b: kn.distanceTo(an), h: h, y: an.y, heel: low.worldToLocal(an.clone()), fq: ft.getWorldQuaternion(new THREE.Quaternion()) }); });
    findB(/upper.?arm/i).forEach(function (u) { var low = null, wr = null; u.traverse(function (o) { if (!o.isBone || o === u) return; if (!low && /lower.?arm|fore.?arm/i.test(o.name)) low = o; else if (low && !wr && /wrist|hand/i.test(o.name)) wr = o; }); if (!low || !wr) return;
      var sh = wp(u), el = wp(low), w0 = wp(wr); arms.push({ u: u, low: low, a: sh.distanceTo(el), b: el.distanceTo(w0), end: low.worldToLocal(w0.clone()), left: sh.x > 0 }); });
    function turn(b, q) { b.parent.getWorldQuaternion(qp); var inv = qp.clone(); if (inv.invert) inv.invert(); else inv.inverse(); b.quaternion.premultiply(qp).premultiply(q).premultiply(inv); g.updateMatrixWorld(true); }   // a turn in the world's own axes, whatever the bone's are
    function aim(b, from, to) { turn(b, qa.setFromUnitVectors(from.normalize(), to.normalize())); }
    function put(b, p) { b.position.copy(b.parent.worldToLocal(p.clone())); g.updateMatrixWorld(true); }
    function reach(u, low, a, b, end, T, pole) {   // two bones brought to a point: the joint's place by their own two lengths, bent toward 'pole'; 'end' is the far end in the lower bone's own axes
      var H = wp(u), D = T.clone().sub(H), d = D.length(), mx = (a + b) * 0.995, mn = Math.abs(a - b) * 1.05 + 1e-4; D.normalize(); d = Math.max(mn, Math.min(mx, d)); var P = H.clone().addScaledVector(D, d), up = pole.clone().addScaledVector(D, -pole.dot(D)).normalize();
      var ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), K = H.clone().addScaledVector(D, a * ca).addScaledVector(up, a * Math.sqrt(1 - ca * ca));
      aim(u, wp(low).sub(H), K.sub(H)); aim(low, low.localToWorld(end.clone()).sub(wp(low)), P.clone().sub(wp(low))); return P; }
    var over = /^wo/.test(name) ? [0.066, 0.115] : [0.085, 0.14];   // how far the seat of their trousers is under the hip joints, on the ground and on a bench (each set down until its skin touched, and read, Dec 16): one number for the pair, so one's top meets the other's trousers
    function sitAt(top, out1, out2) {   // the seat's height, and how far in front of the hips each foot stands
      if (legs.length < 2) return false; var body = legs[0].u.parent, b0 = wp(body), j; put(body, b0.setY(b0.y - (legs[0].h.y + legs[1].h.y) / 2 + top + over[top ? 1 : 0]));
      for (j = 0; j < 2; j++) { var L = legs[j], H = wp(L.u), T = reach(L.u, L.low, L.a, L.b, L.heel, new THREE.Vector3(H.x * 1.25, L.y, H.z + (j ? out2 : out1)), new THREE.Vector3(H.x > 0 ? 0.3 : -0.3, 1, 0));
        put(L.ft, T); L.ft.getWorldQuaternion(qp); turn(L.ft, L.fq.clone().multiply(qp.invert ? qp.clone().invert() : qp.clone().inverse())); }
      arms.forEach(function (A) { var L = legs[(legs[0].h.x > 0) === A.left ? 0 : 1], k = wp(L.low), T = top ? wp(L.u).lerp(k, 0.72) : k; T.add(new THREE.Vector3(top ? 0 : A.left ? 0.05 : -0.05, top ? 0.1 : 0.035, top ? 0 : 0.11)); reach(A.u, A.low, A.a, A.b, A.end, T, new THREE.Vector3(A.left ? 0.8 : -0.8, -0.5, -0.5)); });   /* on the ground each forearm lies over its own knee; on a bench each hand rests on its thigh */
      capture(frame); return true; }
    /* a wave from the seat: the waving arm, its hand and the head from the wave clip, the rest of them as they sit */
    var wav = null; if (WV) { var wa = acts.wave, dW = wa.getClip().duration || 1, hands = findB(/wrist|^hand/i), hy = [], top9 = 0, lo9 = 1e9, hi9 = -1e9, Q9 = []; m.mixer.stopAllAction(); wa.reset(); wa.setEffectiveWeight(1); wa.play();
      var wAt = function (t) { wa.time = t * dW; m.mixer.update(0); g.updateMatrixWorld(true); };
      for (i = 0; i < 32; i++) { wAt(i / 32); hy.push(hands.map(function (b) { return wp(b).y; })); } hy.forEach(function (y) { y.forEach(function (v, n) { if (v > hi9) { hi9 = v; top9 = n; } }); }); hy.forEach(function (y) { lo9 = Math.min(lo9, y[top9]); });
      var t0 = -1, t1 = 0; hy.forEach(function (y, n) { if (y[top9] > lo9 + 0.7 * (hi9 - lo9)) { if (t0 < 0) t0 = n; t1 = n; } });   // only while the hand is up: the first of the 8 is the seat's own pose, so it rises from the knee and goes back to it
      for (i = 0; i < WV - 1; i++) { wAt((t0 + (t1 - t0) * i / (WV - 2)) / 32); Q9.push(bones.map(function (b) { return b.quaternion.clone(); })); } wav = { dur: dW, use: [] };
      var arm9 = hands[top9]; while (arm9 && arm9.parent && /arm|shoulder|clavicle/i.test(arm9.parent.name)) arm9 = arm9.parent; bones.forEach(function (b, n) { var o = b, mine = /head|neck/i.test(b.name); while (o && !mine) { if (o === arm9) mine = true; o = o.parent; } if (mine) wav.use.push([b, Q9.map(function (q) { return q[n]; })]); }); }
    [['sit', 0, 0.6, 0.7], ['seat', 0.45, 0.42, 0.5]].forEach(function (c) {
      if (ia) { m.mixer.stopAllAction(); ia.reset(); ia.play(); ia.time = 0; m.mixer.update(0); g.updateMatrixWorld(true); } if (sitAt(c[1], c[2], c[3])) sat = true; else capture(frame);
      clips[c[0]] = { f0: frame, n: 1, fps: 0, dur: 1 }; frame++; if (!WV) return; clips[c[0] + 'wave'] = { f0: frame, n: WV, fps: WV / wav.dur, dur: wav.dur };
      for (var n = 0; n < WV; n++) { if (n) wav.use.forEach(function (u) { u[0].quaternion.copy(u[1][n - 1]); }); capture(frame); frame++; } });
    if (ia) { m.mixer.stopAllAction(); ia.reset(); ia.play(); m.mixer.update(0); }
    var half = new Uint16Array(out.length); for (i = 0; i < out.length; i++) half[i] = HF(out[i]);
    var tex = new THREE.DataTexture(half, W, rows, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.onUpdate = free859; tex.needsUpdate = true;   /* 859 */
    /* the far band: the same vertices, the ninth part of the triangles that shows most (FAR859 below, worked out once by tools/bake-859-far.js over the whole of their moves). 859: it was clustered here, by cell, from each file's
       own units, and two of the four keep their trousers in others: from 26 m on those two walked about with no legs. A model this table was not made for is drawn whole */
    var T9 = FAR859[name], far = idx; if (T9 && T9[0] === V && T9[1] === I) { var B9 = atob(T9[2]); far = new idx.constructor(B9.length >> 1); for (i = 0; i < far.length; i++) far[i] = B9.charCodeAt(i * 2) | B9.charCodeAt(i * 2 + 1) << 8; }
    var count = function (ix) { var n = [0, 0, 0, 0]; for (var t = 0; t < ix.length; t += 3) { var b = aV[ix[t] * 3 + 2]; n[b === 1 ? 0 : b === 2 ? 1 : b === 4 ? 2 : 3]++; } return n; };   // triangles of each part, so peek() counts what is worn
    var vWalk = clips.walk ? Math.max(0.3, 2 * stride / clips.walk.dur) : 1.2;
    return { name: name, V: V, tex: tex, W: W, rows: rows, rest: rest, col: col, aV: aV, idxNear: idx, idxFar: far, trisNear: I / 3, trisFar: far.length / 3, worn: [count(idx), count(far)], farWhole: far === idx,
      clips: clips, frames: frame, vWalk: vWalk, sat: sat, standMinY: [+minStand.toFixed(3), +maxStand.toFixed(3)], texBytes: half.byteLength };
  }

  /* ---------- 2. one material program for every person: Lambert, its vertex read from the animation texture ---------- */
  var PARS = ['uniform sampler2D uVat724; uniform vec3 uVat724I; uniform float uTime724;', 'attribute vec3 aV724; attribute vec4 aAnim724; attribute vec3 aSkin724; attribute vec3 aTop724; attribute vec3 aBot724; attribute vec3 aHead724; attribute vec4 aFeet724;',
    'vec4 vat724(float k) { float y = floor((k + 0.5) / uVat724I.x); float x = k - y * uVat724I.x; return texture2D(uVat724, vec2((x + 0.5) / uVat724I.x, (y + 0.5) / uVat724I.y)); }'].join('\n');
  var COLOR = ['#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )', 'vColor = vec3( 1.0 );', '#endif', '#ifdef USE_COLOR', 'vColor.xyz *= color.xyz;',
    'float c724 = floor(aV724.y + 0.5); if (c724 == 1.0) vColor.xyz = aSkin724; else if (c724 == 5.0) vColor.xyz = aSkin724 * 0.8; else if (c724 == 2.0 && aTop724.r >= 0.0) vColor.xyz = aTop724;',
    'else if (c724 == 3.0 && aBot724.r >= 0.0) vColor.xyz = aBot724; else if (c724 == 6.0 && aBot724.r >= 0.0) vColor.xyz = aBot724 * 0.78; else if (c724 == 4.0 && aHead724.r >= 0.0) vColor.xyz = aHead724; else if (c724 == 7.0 && aFeet724.r >= 0.0) vColor.xyz = aFeet724.xyz;', '#endif'].join('\n');   /* 830: a headscarf, a ghutra or a hood over the hair; 859: the hair's own colour, the shoes */
  var BEGINN = ['float n724 = max(aAnim724.y, 1.0); float f724 = max(0.0, (uTime724 - aAnim724.w) * aAnim724.z);', 'float i0724 = mod(floor(f724), n724); float i1724 = aAnim724.y > 1.5 ? mod(i0724 + 1.0, n724) : i0724; float t724 = fract(f724);',
    'float k0724 = (aAnim724.x + i0724) * 2.0 * uVat724I.z + aV724.x; float k1724 = (aAnim724.x + i1724) * 2.0 * uVat724I.z + aV724.x;',
    'vec3 p724 = mix(vat724(k0724).xyz, vat724(k1724).xyz, t724);', 'vec3 objectNormal = normalize(mix(vat724(k0724 + uVat724I.z).xyz, vat724(k1724 + uVat724I.z).xyz, t724));'].join('\n');
  function OBC(shader) {   // one function for every people material: r128 keys the program by this function's text, so all of them share ONE program
    var u = this.userData.u724; for (var k in u) shader.uniforms[k] = u[k];
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_vertex>', COLOR)
      .replace('#include <beginnormal_vertex>', BEGINN).replace('#include <begin_vertex>', 'vec3 transformed = mod(floor(aFeet724.w / aV724.z + 0.01), 2.0) < 0.5 ? vec3(0.0) : p724;');   /* 859: a part of this model that this person does not wear folds into one point and draws nothing */
  }
  function placeholderGeo(THREE, cap) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('aV724', new THREE.BufferAttribute(new Float32Array(6), 2)); addInst(THREE, g, cap); return g; }
  function addInst(THREE, g, cap, from) {   // the per-person attributes (shared with the placeholder they replace)
    var mk = function (n, sz) { var a = from ? from.getAttribute(n) : new THREE.InstancedBufferAttribute(new Float32Array(cap * sz), sz); if (!from) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); };
    mk('aAnim724', 4); mk('aSkin724', 3); mk('aTop724', 3); mk('aBot724', 3); mk('aHead724', 3); mk('aFeet724', 4); }

  function init(ctx) {
    if (st.inited) return true; X = ctx || {};
    try {
      if (!X.THREE || !X.scene || !window.WFR_WORLD) { st.fault = 'init: no THREE, scene or WFR_WORLD'; return false; }
      if (X.classic && X.classic()) { st.fault = 'classic look: the people are Standard only (board 645)'; return false; }
      var THREE = X.THREE, root = new THREE.Group(); root.name = 'people724'; root.matrixAutoUpdate = false; root.layers.enable(C.LAYER);
      var ph = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); ph.magFilter = ph.minFilter = THREE.NearestFilter; ph.generateMipmaps = false; ph.needsUpdate = true; st.ph859 = ph;
      for (var m = 0; m < C.MODELS.length; m++) {
        var mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.name = 'people724:' + C.MODELS[m];
        mat.userData.u724 = { uVat724: { value: ph }, uVat724I: { value: new THREE.Vector3(1, 1, 1) }, uTime724: st.uTime }; mat.onBeforeCompile = OBC; st.mats.push(mat);
        for (var l = 0; l < 2; l++) { var cap = l ? C.CAP_FAR : C.CAP_NEAR, im = new THREE.InstancedMesh(placeholderGeo(THREE, cap), mat, cap);
          im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.matrixAutoUpdate = false; im.layers.enable(C.LAYER); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          im.name = 'people724:' + C.MODELS[m] + (l ? ':far' : ':near'); im.userData.m = m; im.userData.lod = l; im.userData.ids = []; root.add(im); st.meshes.push(im); } }
      X.scene.add(root); root.updateMatrixWorld(true); st.root = root; st.inited = true;
      st.programsInit = X.renderer && X.renderer.info ? X.renderer.info.programs.length : null;
      registerBuiltins(); hookFeatures();
      setTimeout(bakeAll, C.BAKE_DELAY);   // after the first frames: one model per step, never in a frame she is flying
      var cv = X.renderer && X.renderer.domElement; if (cv) { cv.addEventListener('webglcontextlost', lost859); cv.addEventListener('webglcontextrestored', function () { setTimeout(bakeAll, C.BAKE_DELAY); }); }   /* 859 */
      return true;
    } catch (e) { st.fault = 'init: ' + (e && e.message || e); return false; }
  }
  function bakeAll() {
    if (st.baking || st.ready || !window.WFR_PEOPLE) { if (!window.WFR_PEOPLE) st.bakeErr = 'people.js did not load'; return; }
    st.baking = true; var i = 0, THREE = X.THREE;
    var next = function () {
      if (i >= C.MODELS.length) { st.baking = false; if (st.redo859) { st.redo859 = false; bakeAll(); return; } st.ready = st.models.filter(Boolean).length > 0; return; }   /* 859: the context went while they were baked: once more */
      var name = C.MODELS[i], at = i; i++;
      WFR_PEOPLE.make(THREE, name, { height: C.HEIGHT, shadow: false }, function (m) {
        var t0 = performance.now();
        try { if (!m) throw new Error('no model ' + name); var b = bakeBody(THREE, m, name); st.models[at] = b; mount(at, b); } catch (e) { st.bakeErr = (st.bakeErr ? st.bakeErr + '; ' : '') + name + ': ' + (e && e.message || e); }
        st.bakeMs += performance.now() - t0; setTimeout(next, C.BAKE_GAP); });
    };
    next();
  }
  function mount(m, b) {   // the baked model into its two meshes: the same vertices, the near index and the clustered far one
    var THREE = X.THREE, pos = new THREE.BufferAttribute(b.rest, 3), col = new THREE.BufferAttribute(b.col, 3), av = new THREE.BufferAttribute(b.aV, 3);
    var u = st.mats[m].userData.u724, was = u.uVat724.value; u.uVat724.value = b.tex; u.uVat724I.value.set(b.W, b.rows, b.V); if (was !== st.ph859) was.dispose();   /* 859 */
    for (var l = 0; l < 2; l++) { var im = st.meshes[m * 2 + l], g = new THREE.BufferGeometry(), old = im.geometry;
      g.setAttribute('position', pos); g.setAttribute('color', col); g.setAttribute('aV724', av); addInst(THREE, g, 0, old); g.setIndex(new THREE.BufferAttribute(l ? b.idxFar : b.idxNear, 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1e7); im.geometry = g; old.dispose(); }
  }

  /* ---------- 3. places: data in, people out ---------- */
  function addPlace(p) {
    if (!p || !p.id) return null; if (st.byId[p.id]) dropPlace(p.id);
    p.f = p.world ? null : WFR_WORLD.frame({ lat: p.lat, lon: p.lon }); p.r = p.r || 300; p.spawns = null; p.grid = null; st.places.push(p); st.byId[p.id] = p; return p; }
  function dropPlace(id) { var p = st.byId[id]; if (!p) return; delete st.byId[id]; st.places = st.places.filter(function (q) { return q !== p; }); st.refreshT = 0; }
  function LL(p, lat, lon) { return WFR_WORLD.toLocal(p.f, lat, lon); }
  function polyLen(P) { var cum = new Float32Array(P.length / 2), s = 0; for (var i = 1; i < P.length / 2; i++) { s += Math.hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); cum[i] = s; } return cum; }
  /* 859 THE WARDROBE. The two men's files share one skeleton and one set of moves, and so do the two women's (to 1 cm, measured), so one's head and top go with the other's trousers and shoes: everyone is drawn from their pair of models, each with the parts they
     wear (wear: the bits from the even one, the bits from the odd one). The builder keeps his helmet and vest together, where people walk and work, one man in seven; nobody else wears them. Hair and shoes have their own natural colours. All of it from the person's own
     seeded stream, so nobody's place, name, words or clothes' colours moved. DRAFT, Marth's pen */
  var HAIR859 = { dark: [0x15100d, 0x1c1411, 0x241812, 0x2f1f16, 0x15100d, 0x1c1411, 0x1a120e, 0x241812, 0x120d0b, 0x2a1b13, 0x6f6a66], mid: [0x1c1411, 0x2f1f16, 0x442c1c, 0x15100d, 0x5a3a24, 0x2f1f16, 0x241812, 0x442c1c, 0x1c1411, 0x8a8580], fair: [0x2f1f16, 0x5a3a24, 0x7a5230, 0xa67c46, 0xc7a468, 0x8a3f1e, 0x5a3a24, 0x2f1f16, 0x442c1c, 0x7a5230, 0x9c9792] }, SHOES859 = [0xf1efe9, 0x1f1f22, 0x7a2430, 0x27406b, 0x5b4332, 0xd8d2c6, 0x3d5a4a, 0x2b2b2f];
  function wear859(sp, p, o) { var r = rng(hash(sp.id + ':wear')), q = [r(), r(), r(), r(), r(), r()], k = sp.skin[0] * 0.3 + sp.skin[1] * 0.6 + sp.skin[2] * 0.1, w;   // w: which of the pair each part is from (head, body, legs, feet)
    if (sp.model < 2) w = sp.model === 1 && q[0] < 0.3 && (sp.role === 'walker' || sp.role === 'local') && sp.kind !== 'sit' && !o.child && !sp.head && !p.reg ? [1, 1, 1, 1] : [0, 0, +(q[2] < 0.5), +(q[3] < 0.5)];
    else w = p.reg ? [+(q[0] < 0.5), 1, 1, +(q[3] < 0.5)] : [+(q[0] < 0.5), +(q[1] < 0.5), +(q[2] < 0.5), +(q[3] < 0.5)];   // 830's countries: the covered top and trousers
    if (sp.kind === 'sit' && sp.model > 1) w[2] = 1;   // a skirt has no lap under it: seated, the trousers
    sp.wear = [0, 0]; w.forEach(function (b, n) { sp.wear[b] |= 1 << n; }); sp.hair = sp.head || rgb(pick(r, k < 0.3 ? HAIR859.dark : k < 0.55 ? HAIR859.mid : HAIR859.fair)); sp.feet = rgb(pick(r, SHOES859));
    if (sp.model > 1 && !w[1] && !w[2] && sp.top && q[4] < 0.6) sp.bot = sp.top; }   // her dress, all of it one colour as it was made, more often than not
  function person(p, r, o) {   // one townsperson, all of it from r (the place's seeded stream): never Math.random
    var role = o.role || 'local', loc = p.folk || 'jm', visitor = loc === 'jm' && r() < (role === 'walker' || role === 'local' || role === 'vendor' || role === 'guide' ? 0.12 : 0.45);
    var model = Math.floor(r() * C.MODELS.length) % C.MODELS.length, fem = model >= 2;
    var skin = rgb(pick(r, loc === 'jm' && !visitor ? SKIN_LOCAL : SKIN_ALL)), top = null, bot = null;
    if (role === 'guide') { top = rgb(GUIDE_TOP); bot = rgb(GUIDE_BOT); }
    else if (role === 'bather' || role === 'swimmer' || role === 'climber' || (role === 'beach' && r() < 0.5)) { top = fem ? rgb(pick(r, SWIM)) : (r() < 0.7 ? skin.slice() : rgb(pick(r, TOPS))); bot = rgb(pick(r, SWIM)); }
    else { top = r() < 0.15 ? null : rgb(pick(r, TOPS)); bot = r() < 0.15 ? null : rgb(pick(r, BOTS)); }
    var head = null; if (p.reg && window.WFR_LIFE790 && WFR_LIFE790.outfit830 && (role === 'local' || role === 'walker')) { var o8 = WFR_LIFE790.outfit830(p.reg, r); skin = o8.skin; top = o8.c1; bot = o8.c2; head = o8.c4 && (o8.c4[3] & 2) ? o8.c4.slice(0, 3) : null; }   /* 830: North Africa and the Middle East dress as they truly do (world-life790.js's table) */
    var names = p.reg && NAMES830[p.reg] ? NAMES830[p.reg] : loc === 'gt' ? NAMES_GT : loc === 'us' ? NAMES_US : (visitor || loc === 'world') ? NAMES_VISIT : NAMES_JM, R0 = ROLE[role] || ROLE.local, lines = p.lines || (loc === 'gt' ? LINES_GT : loc === 'us' ? LINES_US : loc === 'world' ? ROLE.local[2].slice(0, 2) : R0[2]);   // refine-1: 'world' = a features tile beyond Jamaica (no falls, no Tahoe in its words)
    var sp = { id: p.id + ':' + p.spawns.length, place: p.id, role: role, model: model, scale: (0.92 + r() * 0.16) * (o.child ? 0.72 : 1), skin: skin, top: top, bot: bot, head: head,
      kind: o.kind || 'stand', clip: o.clip || 'idle', x: o.x || 0, z: o.z || 0, yaw: o.yaw != null ? o.yaw : r() * Math.PI * 2, phase: r() * 8, name: pick(r, names), line: pick(r, lines), emoji: R0[1], title: R0[0] };
    if (o.path) { sp.kind = 'walk'; sp.clip = 'walk'; sp.path = o.path; sp.cum = polyLen(o.path); sp.L = sp.cum[sp.cum.length - 1]; sp.v = o.v || (0.95 + r() * 0.45); sp.s0 = r() * sp.L * 2; sp.side = o.side || 0;
      var mid = at(sp, sp.L / 2); sp.x = mid[0]; sp.z = mid[1]; }
    if (sp.kind === 'walk' && !(sp.L > 2)) { sp.kind = 'stand'; sp.clip = 'idle'; sp.path = null; }
    wear859(sp, p, o); p.spawns.push(sp); return sp;
  }
  function at(sp, s, ex, o) {   // the point s metres along a walker's path (and its heading), its side offset applied (plus ex, 854's step aside); into o when given
    var P = sp.path, cum = sp.cum, n = cum.length, lo = 0, hi = n - 1, sd = sp.side + (ex || 0); s = Math.max(0, Math.min(sp.L, s));
    while (hi - lo > 1) { var md = (lo + hi) >> 1; if (cum[md] <= s) lo = md; else hi = md; }
    var seg = Math.max(1e-6, cum[hi] - cum[lo]), t = (s - cum[lo]) / seg, x0 = P[lo * 2], z0 = P[lo * 2 + 1], dx = P[hi * 2] - x0, dz = P[hi * 2 + 1] - z0, l = Math.hypot(dx, dz) || 1;
    o = o || [0, 0, 0]; o[0] = x0 + dx * t + (dz / l) * sd; o[1] = z0 + dz * t - (dx / l) * sd; o[2] = Math.atan2(dx, dz); return o;
  }
  function spotsBuild(p, r) {   // generic data spots (lat/lon): squares, streets, beaches
    (p.spots || []).forEach(function (s, si) {
      var rr = rng(hash(p.id + ':spot' + si)), c = LL(p, s.lat, s.lon), n = s.n || 10, rad = s.r || 20;
      if (s.kind === 'street' && s.to) { var e = LL(p, s.to[0], s.to[1]), path = new Float32Array([c.x, c.z, e.x, e.z]);
        for (var i = 0; i < n; i++) person(p, rr, { role: 'walker', path: path, side: (rr() < 0.5 ? -1 : 1) * (2 + rr() * 2) }); return; }
      for (var j = 0; j < n; j++) { var a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * rad, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, u = rr();
        if (u < 0.3) { var a2 = rr() * Math.PI * 2, L = 15 + rr() * 30; person(p, rr, { role: 'walker', path: new Float32Array([x, z, x + Math.cos(a2) * L, z + Math.sin(a2) * L]) }); }
        else person(p, rr, { role: s.kind === 'beach' ? 'beach' : 'local', x: x, z: z, kind: u < 0.5 ? 'sit' : 'stand', clip: u < 0.5 ? 'sit' : u < 0.7 ? 'interact' : u < 0.8 ? 'wave' : 'idle' }); }
    });
  }
  function gridOf(p) { var grid = new Map(); p.spawns.forEach(function (sp, i) { if (sp.gone) return; var k = Math.floor(sp.x / C.CELL) + ',' + Math.floor(sp.z / C.CELL); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }); p.grid = grid; }
  /* 859: a map tile's townsfolk were set down beside their house by its size alone, so 2 in 5 in downtown Toronto stood inside the house next door, and 1 in 10 in the road. Once world-life790.js has read the tile's
     houses, roads and water (clear859), each one steps round their house to the nearest free ground, and a walk that ran through walls keeps its longest clear stretch. Who they are never changes (id, name, looks):
     an errand of hers may be theirs. One with no free ground at all is left out, unless an errand names them */
  function settle859(p) {
    var L = window.WFR_LIFE790, W = window.WFR_WORLD, Q = window.WFR_QUESTS720, moved = 0, out = 0; if (!L || !L.clear859) { p.settle = false; return; }
    function ok(x, z, by) { var ll = W.toLatLon(p.f, x, z); return L.clear859(p.id.slice(2), ll.lat, ll.lon, by); } if (ok(0, 0) === null) return; p.settle = false;
    p.spawns.forEach(function (sp) { var k, q, x, z, a, d, i0 = -1, b0 = 0, b1 = -1, n, m = sp.mid;
      if (sp.kind === 'walk') { for (k = 0, n = Math.floor(sp.L / 2); k <= n + 1; k++) { q = k <= n ? at(sp, k * 2) : null; if (q && ok(q[0], q[1], true) !== false) { if (i0 < 0) i0 = k; if (k - i0 > b1 - b0 || b1 < 0) { b0 = i0; b1 = k; } } else i0 = -1; }
        if (b0 === 0 && b1 === n) return; moved++; if (b1 - b0 >= 3) { q = at(sp, b0 * 2); m = at(sp, b1 * 2); sp.path = new Float32Array([q[0], q[1], m[0], m[1]]); sp.cum = polyLen(sp.path); sp.L = sp.cum[sp.cum.length - 1]; sp.side = 0; sp.s0 %= 2 * sp.L; q = at(sp, sp.L / 2); sp.x = q[0]; sp.z = q[1]; return; }
        q = at(sp, 0); sp.kind = 'stand'; sp.clip = 'idle'; sp.path = null; sp.x = q[0]; sp.z = q[1]; m = [q[0], q[1] + 0.01]; }
      if (ok(sp.x, sp.z) !== false) return; if (!m) m = [sp.x, sp.z + 2]; a = Math.atan2(sp.z - m[1], sp.x - m[0]); d = Math.max(2.5, Math.hypot(sp.x - m[0], sp.z - m[1]));
      for (k = 1; k < 108; k++) { n = [1, 1.5, 2.2, 3.2, 4.5, 6, 8, 11, 15][Math.floor(k / 12)]; x = m[0] + Math.cos(a + k * Math.PI / 6) * d * n; z = m[1] + Math.sin(a + k * Math.PI / 6) * d * n; if (ok(x, z) !== true) continue; sp.yaw += Math.atan2(x - m[0], z - m[1]) - Math.atan2(sp.x - m[0], sp.z - m[1]); sp.x = x; sp.z = z; moved++; return; }
      if (!(Q && Q.wants859 && Q.wants859(sp.id))) { sp.gone = true; out++; } });
    gridOf(p); p.settled = [moved, out]; }
  function ensureSpawns(p) {
    if (p.spawns) return; p.spawns = []; var r = rng(hash(p.id));
    try { if (p.build) p.build(p, r, function (rr, o) { var sp = person(p, rr, o); if (o.title) sp.title = o.title; if (o.line) sp.line = o.line; if (o.name) sp.name = o.name; if (o.emoji) sp.emoji = o.emoji; return sp; }); spotsBuild(p, r); } catch (e) { st.fault = 'build ' + p.id + ': ' + (e && e.message || e); }
    gridOf(p);
    var sig = 2166136261 >>> 0; p.spawns.forEach(function (sp) { sig = hash(sig + '|' + sp.id + sp.model + sp.kind + sp.x.toFixed(2) + sp.z.toFixed(2) + sp.skin.join() + (sp.top || '') + (sp.bot || '') + (sp.L || 0).toFixed(1)); }); p.sig = sig;
  }

  /* DUNN'S RIVER, from its own baked data (world712-dunns.js: OSM roads, the falls' terraces, the beach classes, POIs) */
  function dunnsBuild(p, r) {
    var P = window.WFR_DUNNS712, d = X.dData ? X.dData() : null; if (!P || !d) return;
    var T = d.terr, i, j, k, rr;
    var fall = []; for (i = 0; i < T.length; i += 7) { if (!fall.length || Math.hypot(fall[fall.length - 2] - T[i], fall[fall.length - 1] - T[i + 1]) > 0.5) fall.push(T[i], T[i + 1]); fall.push(T[i + 3], T[i + 4]); }
    var up = new Float32Array(fall.length); for (i = 0; i < fall.length; i += 2) { up[i] = fall[fall.length - 2 - i]; up[i + 1] = fall[fall.length - 1 - i]; }   // foot to top
    rr = rng(hash(p.id + ':chains'));
    for (var ch = 0; ch < 3; ch++) { var s0 = rr() * 200, chain = { s0: s0, gap: 1.1, span: 7 * 1.1, paused: 0, kMin: 1 }; for (k = 0; k < 8; k++) { var sp = person(p, rr, { role: k === 0 ? 'guide' : 'climber', path: up, v: 0.32, side: (k % 2 ? 0.35 : -0.35) + (ch - 1) * 2.4 }); sp.s0 = s0 - k * 1.1; sp.chain = chain; sp.ck = k; } }   // a guide leads, seven follow a pace behind, hand to hand (854: and the chain turns back together, posNow)
    rr = rng(hash(p.id + ':bathers'));
    for (i = 0; i < T.length; i += 7) { var pool = Math.abs(T[i + 2] - T[i + 5]) < 2, n = pool ? 5 : 1; for (k = 0; k < n; k++) { var t = rr(), x = T[i] + (T[i + 3] - T[i]) * t, z = T[i + 1] + (T[i + 4] - T[i + 1]) * t, dx = T[i + 3] - T[i], dz = T[i + 4] - T[i + 1], l = Math.hypot(dx, dz) || 1, off = (rr() * 2 - 1) * T[i + 6] * 0.75, u = rr();
      person(p, rr, { role: 'bather', x: x + dz / l * off, z: z - dx / l * off, kind: u < 0.25 ? 'sit' : 'stand', clip: u < 0.25 ? 'sit' : u < 0.45 ? 'wave' : u < 0.6 ? 'interact' : 'idle' }); } }
    var foot = P.dunns ? P.dunns.bottom : [fall[fall.length - 2], fall[fall.length - 1]];
    rr = rng(hash(p.id + ':foot'));
    for (k = 0; k < 6; k++) { var a = rr() * Math.PI * 2, dd = 14 + rr() * 10; person(p, rr, { role: k < 2 ? 'guide' : 'vendor', x: foot[0] + Math.cos(a) * dd, z: foot[1] + Math.sin(a) * dd, clip: k < 2 ? 'wave' : 'interact', yaw: Math.atan2(foot[0] - (foot[0] + Math.cos(a) * dd), foot[1] - (foot[1] + Math.sin(a) * dd)) }); }
    /* the beach: sand cells near the falls' mouth; waders in the shallows in front of it */
    rr = rng(hash(p.id + ':beach')); var N = d.n, H0 = d.half, CE = d.cell, sand = [], shallow = [];
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var cx = -H0 + i * CE, cz = -H0 + j * CE; if (Math.hypot(cx - foot[0], cz - foot[1]) > 900) continue; var c = d.cls[j * N + i];
      if (c === 1) sand.push([cx, cz]); else if (c === 9 && X.dG) { var gy = X.dG(cx, cz); if (gy > -1.1 && gy < -0.25) shallow.push([cx, cz]); } }
    sand.forEach(function (s) { for (var q = 0; q < 4; q++) { var x = s[0] + (rr() - 0.5) * CE, z = s[1] + (rr() - 0.5) * CE, u = rr();
      if (u < 0.2) { var a2 = rr() * Math.PI * 2; person(p, rr, { role: 'beach', path: new Float32Array([x, z, x + Math.cos(a2) * 22, z + Math.sin(a2) * 22]), v: 0.8 }); }
      else person(p, rr, { role: 'beach', x: x, z: z, kind: u < 0.6 ? 'sit' : 'stand', clip: u < 0.6 ? 'sit' : u < 0.8 ? 'idle' : 'wave' }); } });
    shallow.slice(0, 40).forEach(function (s) { if (rr() < 0.5) person(p, rr, { role: 'swimmer', x: s[0] + (rr() - 0.5) * CE, z: s[1] + (rr() - 0.5) * CE, clip: rr() < 0.4 ? 'wave' : 'idle' }); });
    /* the streets and paths (OSM): walkers on the pavement, both ways, a run of at most 140 m each */
    rr = rng(hash(p.id + ':roads')); var Ld = d.roads, every = { 3: 160, 4: 110, 5: 90, 6: 55 };
    for (var w = 0; w < Ld.n; w++) { var kk = Ld.k[w], gap = every[kk]; if (!gap) continue; var pts = []; for (i = Ld.off[w]; i < Ld.off[w + 1]; i++) pts.push(Ld.P[i * 3] * Ld.q[0], Ld.P[i * 3 + 1] * Ld.q[0]);
      if (pts.length < 4) continue; var full = new Float32Array(pts), cum = polyLen(full), L = cum[cum.length - 1], cnt = Math.floor(L / gap + rr()), wd = Ld.w[w] ? Ld.w[w] / 20 : 2.5;
      for (k = 0; k < cnt; k++) { var a0 = rr() * Math.max(0, L - 140), seg = []; for (i = 0; i < cum.length; i++) if (cum[i] >= a0 && cum[i] <= a0 + 140) seg.push(full[i * 2], full[i * 2 + 1]);
        if (seg.length < 4) { var mi = Math.min(cum.length - 2, Math.max(0, cum.findIndex(function (v) { return v >= a0; }))); seg = [full[mi * 2], full[mi * 2 + 1], full[mi * 2 + 2], full[mi * 2 + 3]]; }
        person(p, rr, { role: 'walker', path: new Float32Array(seg), side: (rr() < 0.5 ? -1 : 1) * (kk === 6 ? rr() * 0.6 : wd + 0.8) }); } }
    /* the named places (OSM POIs: hotels, piers, the park): a small crowd at each */
    rr = rng(hash(p.id + ':pois'));
    (P.pois || []).forEach(function (q) { if (/falls/i.test(q.n) && q.e === '💦') return; var n = /pier|hotel|club|jewel/i.test(q.n) ? 10 : 6;
      for (k = 0; k < n; k++) { var a = rr() * Math.PI * 2, dd = 4 + Math.sqrt(rr()) * 16, x = q.x + Math.cos(a) * dd, z = q.z + Math.sin(a) * dd, u = rr();
        if (u < 0.25) { var a2 = rr() * Math.PI * 2; person(p, rr, { role: 'local', path: new Float32Array([x, z, x + Math.cos(a2) * 30, z + Math.sin(a2) * 30]) }); }
        else person(p, rr, { role: 'local', x: x, z: z, kind: u < 0.4 ? 'sit' : 'stand', clip: u < 0.4 ? 'sit' : u < 0.6 ? 'interact' : u < 0.7 ? 'wave' : 'idle' }); } });
    /* nobody in the sea or under it: a person whose ground is under the water (the falls apart) waits ashore */
    p.spawns = p.spawns.filter(function (sp) { if (sp.role === 'swimmer') return true; if (sp.kind === 'walk') { var m0 = at(sp, 0), m1 = at(sp, sp.L); return X.dG(m0[0], m0[1]) > 0.15 && X.dG(m1[0], m1[1]) > 0.15; } return X.dG(sp.x, sp.z) > 0.15; });
    p.spawns.forEach(function (sp, i2) { sp.id = p.id + ':' + i2; });
  }
  function registerBuiltins() {
    var P = window.WFR_DUNNS712 && WFR_DUNNS712.place;
    if (P) addPlace({ id: 'dunns', name: P.name, lat: P.lat, lon: P.lon, r: 3600, folk: 'jm', build: dunnsBuild,
      host: function () { var D = X.D; return D && D.group && (D.group.parent === X.scene || (D.hold && D.group.parent === D.hold)) && D.d ? D.group : null; },
      ground: function (lx, lz) { return (X.WATER || 0) + X.dG(lx, lz); } });
    /* Antigua and Tahoe stand on the streamed ground (H) in the travel zone until their own builders hand a host and a ground (addPlace again, same id).
       Coordinates DRAFT from memory, for Izumi to check on a chart before they ship. */
    addPlace({ id: 'antigua', name: 'Antigua Guatemala', lat: 14.5574, lon: -90.7335, r: 500, folk: 'gt',
      spots: [{ kind: 'square', lat: 14.5574, lon: -90.7335, r: 45, n: 34 }, { kind: 'street', lat: 14.5585, lon: -90.7339, to: [14.5603, -90.7342], n: 14 }, { kind: 'street', lat: 14.5574, lon: -90.7320, to: [14.5574, -90.7352], n: 10 }] });
    addPlace({ id: 'tahoe', name: 'Lake Tahoe (Heavenly Village)', lat: 38.9558, lon: -119.9426, r: 500, folk: 'us',
      spots: [{ kind: 'square', lat: 38.9558, lon: -119.9426, r: 35, n: 24 }, { kind: 'street', lat: 38.9549, lon: -119.9440, to: [38.9568, -119.9412], n: 12 }] });
  }

  /* ---------- 4. the world features hook (buildings anywhere she lands): spec in the header; a stub until the module lands ---------- */
  function hookFeatures() {
    var F = window.WFR_FEATURES; if (st.featHooked || !F || typeof F.onTile !== 'function') return; st.featHooked = true;
    try { F.onTile(function (a, x, y, feed) { featureTile(typeof a === 'object' ? a : fromFeed(a, x, y, feed)); }); if (typeof F.onDrop === 'function') F.onDrop(function (a, x, y) { featureDrop(typeof a === 'object' ? a && (a.key || [a.z, a.x, a.y].join('/')) : [a, x, y].join('/')); }); } catch (e) { st.featFault = String(e && e.message || e); }
  }
  /* refine-1 (Nov 5): world-features.js calls cb(z, x, y, feed) and onDrop cb(z, x, y); feed.buildings = [{ h, id, rings: [Float64Array lon, lat, ...] }],
     feed.landuse / landcover = [{ cls, subclass, rings }]. Read into the spec's tile: each footprint's middle and half-size (m), the near ring (z14) only,
     capped (BMAX footprints, LMAX landuse); townsfolk by Jamaica's own are Jamaican, elsewhere the world's (visitors' names, the place-free lines). */
  var BMAX = 240, LMAX = 6, JM_BOX = [17.6, -78.5, 18.6, -76.1];
  function ringMid(r) { var n = r.length >> 1, a = [1e9, 1e9, -1e9, -1e9]; for (var i = 0; i < n; i++) { var o = r[2 * i], l = r[2 * i + 1]; a[0] = Math.min(a[0], o); a[1] = Math.min(a[1], l); a[2] = Math.max(a[2], o); a[3] = Math.max(a[3], l); }
    if (!n) return null; var la = (a[1] + a[3]) / 2, lo = (a[0] + a[2]) / 2; return { lat: la, lon: lo, w: (a[2] - a[0]) * 111320 * Math.cos(la * Math.PI / 180), d: (a[3] - a[1]) * 111320 }; }   // the box's middle (an OSM ring is closed: its first vertex comes twice, so a vertex mean leans to a corner)
  function inBuilt(lat, lon) {   // inside a hand-built place (Dunn's, Antigua, Tahoe: their own crowds, and Dunn's baked shore): no tile townsfolk there (they stood on its water)
    for (var i = 0; i < st.places.length; i++) { var p = st.places[i]; if (p.world || p.lat == null || String(p.id).indexOf('f:') === 0 || p.id === 'guard724') continue;
      var dx = (lon - p.lon) * 111320 * Math.cos(p.lat * Math.PI / 180), dz = (lat - p.lat) * 111320; if (dx * dx + dz * dz < p.r * p.r) return true; }
    return false; }
  function fromFeed(z, x, y, feed) {
    if (!feed || !(z >= 14)) return null; var B = [], lu = [], i, m;
    for (i = 0; i < (feed.buildings || []).length && B.length < BMAX; i++) { var r = feed.buildings[i].rings && feed.buildings[i].rings[0]; if (!r || r.length < 6 || !(m = ringMid(r)) || inBuilt(m.lat, m.lon)) continue; B.push({ lat: m.lat, lon: m.lon, r: Math.min(40, Math.max(3, Math.max(m.w, m.d) / 2)) }); }
    [feed.landuse || [], feed.landcover || []].forEach(function (L) { for (var j = 0; j < L.length && lu.length < LMAX; j++) { var k = (L[j].cls || '') + ' ' + (L[j].subclass || ''), q = L[j].rings && L[j].rings[0];
      if (!/park|grass|retail|commercial|square|beach/.test(k) || !q || q.length < 6 || !(m = ringMid(q)) || inBuilt(m.lat, m.lon)) continue; lu.push({ kind: k, lat: m.lat, lon: m.lon }); } });
    var c = B[0] || lu[0], jm = c && c.lat > JM_BOX[0] && c.lat < JM_BOX[2] && c.lon > JM_BOX[1] && c.lon < JM_BOX[3];
    return { key: z + '/' + x + '/' + y, buildings: B, landuse: lu, folk: jm ? 'jm' : 'world', reg: c && window.WFR_SACRED830 ? WFR_SACRED830.region(c.lat, c.lon) : null };   /* 830 */
  }
  function featureTile(tile) {
    try {
      if (!tile) return null; var key = tile.key || [tile.z, tile.x, tile.y].join('/'), B = tile.buildings || [], lls = [];
      B.forEach(function (b) { var ll = b.lat != null ? { lat: b.lat, lon: b.lon } : b.ll ? { lat: b.ll[0], lon: b.ll[1] } : (b.x != null && tile.frame) ? WFR_WORLD.toLatLon(tile.frame, b.x, b.z) : null; if (ll && isFinite(ll.lat) && isFinite(ll.lon)) lls.push({ ll: ll, b: b }); });
      var lu = (tile.landuse || []).filter(function (u) { return u && isFinite(u.lat) && isFinite(u.lon); });
      if (!lls.length && !lu.length) return null;
      var la = 0, lo = 0, all = lls.map(function (q) { return q.ll; }).concat(lu); all.forEach(function (q) { la += q.lat; lo += q.lon; }); la /= all.length; lo /= all.length;
      st.featTiles++;
      return addPlace({ id: 'f:' + key, settle: true, name: 'tile ' + key, lat: la, lon: lo, r: 2000, folk: tile.folk || 'jm', reg: tile.reg || null, build: function (p, r) {
        var rr = rng(hash(p.id + ':doors')), doors = [], n = 0;
        lls.forEach(function (q) { if (n >= 40 || rr() > 0.35) return; var c = LL(p, q.ll.lat, q.ll.lon), half = q.b.r || (q.b.w && q.b.d ? Math.max(q.b.w, q.b.d) / 2 : 6), a = rr() * Math.PI * 2, x = c.x + Math.cos(a) * (half + 1.5), z = c.z + Math.sin(a) * (half + 1.5), u = rr(); n++;
          doors.push([x, z]); person(p, rr, { role: 'local', x: x, z: z, kind: u < 0.2 ? 'sit' : 'stand', clip: u < 0.2 ? 'sit' : u < 0.45 ? 'interact' : u < 0.55 ? 'wave' : 'idle', yaw: Math.atan2(c.x - x, c.z - z) + Math.PI }).mid = [c.x, c.z]; });
        for (var i = 1; i < doors.length; i++) if (rr() < 0.4 && Math.hypot(doors[i][0] - doors[i - 1][0], doors[i][1] - doors[i - 1][1]) < 120) { var a0 = doors[i - 1], a1 = doors[i], ddx = a1[0] - a0[0], ddz = a1[1] - a0[1], dL = Math.hypot(ddx, ddz), kk = W854.ON && dL > 4 ? 1.3 / dL : 0;   /* 854: a walker turns 1.3 m short of the one standing at each door (it used to end its run inside them) */
          person(p, rr, { role: 'walker', path: new Float32Array([a0[0] + ddx * kk, a0[1] + ddz * kk, a1[0] - ddx * kk, a1[1] - ddz * kk]) }); }
        lu.forEach(function (u, ui) { if (!/park|grass|retail|commercial|square|beach/.test(u.kind || '')) return; var c = LL(p, u.lat, u.lon), m = /park|grass|beach/.test(u.kind) ? 5 : 7;
          for (var k = 0; k < m; k++) { var a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * 18, w = rr(); person(p, rr, { role: /beach/.test(u.kind) ? 'beach' : 'local', x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, kind: w < 0.4 ? 'sit' : 'stand', clip: w < 0.4 ? 'sit' : 'idle' }).mid = [c.x, c.z]; } });
      } });
    } catch (e) { st.featFault = String(e && e.message || e); return null; }
  }
  function featureDrop(key) { if (key) dropPlace('f:' + key); }

  /* ---------- 5. each frame: which places are here, who is near her, and where each one stands ---------- */
  function originOf(p) {   // the place's own (0, 0) in the world, or null if she is not near it: a host's matrix, else lat/lon through the travel frame
    if (p.world) return (X.TR && X.TR.on) ? null : { host: null, x: 0, z: 0 };
    if (p.host) { var h = p.host(); if (!h) return null; h.updateMatrixWorld(); return { host: h }; }
    var TR = X.TR; if (!TR || !TR.on || !TR.f) return null; var S = X.S;
    if (p.exact) {   /* 859: two flat patches of one Earth differ by a hair of scale (0.15 % ten km apart: 2 m at a tile's corner, a sidewalk's whole width). A place that asks for it is laid with that scale, worked out once a frame of the world */
      if (p.eF !== TR.f) { var e8 = WFR_WORLD.toLocal(TR.f, p.lat, p.lon); p.eF = TR.f; p.eO = { host: null, x: e8.x, z: e8.z, s: TR.f.k && p.f.k ? TR.f.k / p.f.k : 1 }; }
      return Math.hypot(S.pos.x - p.eO.x, S.pos.z - p.eO.z) > p.r + C.VIEW ? null : p.eO; }
    var o = WFR_WORLD.toLocal(TR.f, p.lat, p.lon);
    if (Math.hypot(S.pos.x - o.x, S.pos.z - o.z) > p.r + C.VIEW) return null; return { host: null, x: o.x, z: o.z };
  }
  function toWorld(o, lx, ly, lz, out) {
    if (o.host) { var e = o.host.matrixWorld.elements; out[0] = e[0] * lx + e[4] * ly + e[8] * lz + e[12]; out[1] = e[1] * lx + e[5] * ly + e[9] * lz + e[13]; out[2] = e[2] * lx + e[6] * ly + e[10] * lz + e[14]; out[3] = Math.atan2(e[8], e[10]); }
    else { var k8 = o.s || 1; out[0] = o.x + lx * k8; out[1] = ly; out[2] = o.z + lz * k8; out[3] = 0; } return out; }
  function herLocal(o) { var S = X.S; if (o.host) { var e = o.host.matrixWorld.elements; return [S.pos.x - e[12], S.pos.z - e[14]]; } var k8 = o.s || 1; return [(S.pos.x - o.x) / k8, (S.pos.z - o.z) / k8]; }
  function groundL(p, o, lx, lz) { if (o.host && p.ground) return p.ground(lx, lz); var k8 = o.s || 1, w = (X.H || X.groundAt)(o.x + lx * k8, o.z + lz * k8); if (p.world && X.groundAt) w = X.groundAt(o.x + lx, o.z + lz); return w; }
  /* 859: a neighbour on a sidewalk (world-quests.js, p.lift: how far the city lays its sidewalks over the ground). From afar the ground and that lift; beside her, when she is on foot, the pavement's own
     top, the one her own feet stand on (walk798H has just asked for it, so nothing new is built), and where no pavement is drawn, the ground */
  function feet859(E) {
    var g = Math.max(0, groundL(E.p, E.o, E.sp.x, E.sp.z)), F = window.WFR_FEATURES, s; if (E.d > 12 || X.S.mode !== 'walk' || !F || !F.surface798) return g + E.p.lift;
    toWorld(E.o, E.sp.x, g, E.sp.z, W4); s = F.surface798(W4[0], W4[2]); return s != null && s > g ? s : g; }
  /* 859: how far what the city laid under a spot (its sidewalks, streets) stands over the ground: world-life790.js keeps where. 0 at home, inside a hosted place, and where nothing is laid: people stood half a metre down in the sidewalk */
  function pave859(p, o, lx, lz) { var L = window.WFR_LIFE790, k8 = o.s || 1; return o.host || p.world || !L || !L.laid859 ? 0 : L.laid859(o.x + lx * k8, o.z + lz * k8); }
  function rtOf(id) { var r = st.rt.get(id); if (!r) { r = { paused: 0, hold: false, holdT: 0, release: 0 }; st.rt.set(id, r); } return r; }
  function posNow(sp, out, ex) {   // where a townsperson is at the clock now (walkers: back and forth along their run; a held one keeps its spot); ex: 854's step aside
    if (sp.cross && window.WFR_INTERIORS729) return WFR_INTERIORS729.crossPos(sp, st.uTime.value, out);   /* 729: the Scramble crosses on its light */
    if (sp.kind !== 'walk') { out[0] = sp.x; out[1] = sp.z; out[2] = sp.yaw; out[3] = 1; return out; }
    var r = st.rt.get(sp.id), t, u, fwd, q, ch = sp.chain;
    if (ch && W854.ON) {   /* 854: a chain is one body: at the top (and the foot) all eight turn back together, the last one leading down, so nobody walks back through it */
      var Lc = Math.max(0.5, sp.L - ch.span); t = st.uTime.value - ch.paused; u = ((ch.s0 + sp.v * t) % (2 * Lc) + 2 * Lc) % (2 * Lc); fwd = u < Lc; q = at(sp, (fwd ? u : 2 * Lc - u) + ch.span - sp.ck * ch.gap, ex, AT854); }
    else { t = st.uTime.value - (r ? r.paused : 0); u = ((sp.s0 + sp.v * t) % (2 * sp.L) + 2 * sp.L) % (2 * sp.L); fwd = u < sp.L; q = at(sp, fwd ? u : 2 * sp.L - u, ex, AT854); }
    out[0] = q[0]; out[1] = q[1]; out[2] = fwd ? q[2] : q[2] + Math.PI; out[3] = fwd ? 1 : 0; return out; }

  var TMP = [0, 0, 0], W4 = [0, 0, 0, 0], AT854 = [0, 0, 0];   // AT854: posNow's point, kept (copied out at once: no garbage a frame)
  function refresh(acts) {
    var cand = [];
    for (var a = 0; a < acts.length; a++) { var p = acts[a].p, o = acts[a].o; ensureSpawns(p); if (p.settle) settle859(p); var h = herLocal(o), R = C.VIEW + 80, i0 = Math.floor((h[0] - R) / C.CELL), i1 = Math.floor((h[0] + R) / C.CELL), j0 = Math.floor((h[1] - R) / C.CELL), j1 = Math.floor((h[1] + R) / C.CELL);
      for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) { var L = p.grid.get(i + ',' + j); if (!L) continue;
        for (var k = 0; k < L.length; k++) { var sp = p.spawns[L[k]]; posNow(sp, TMP); var d = Math.hypot(TMP[0] - h[0], TMP[1] - h[1]); if (d < C.VIEW) cand.push({ sp: sp, p: p, o: o, d: d, k: p.first ? d - 1000 : d }); } } }
    cand.sort(function (x, y) { return x.k - y.k; });   /* 859: the few neighbours who may have an errand first, then everyone by distance: at 48 drawn, a busy street never takes the one she is looking for */
    var used = st.meshes.map(function () { return 0; }), nNear = 0, set = [], byId = new Map();
    for (var c = 0; c < cand.length && set.length < C.MAX_ALL; c++) { var e = cand[c], w = e.sp.wear, b0 = (e.sp.model >> 1) * 4, l = e.d < C.NEAR && nNear < C.MAX_NEAR ? 0 : 1, room = function (l) { var cap = l ? C.CAP_FAR : C.CAP_NEAR; return !(w[0] && used[b0 + l] >= cap) && !(w[1] && used[b0 + 2 + l] >= cap); };   /* 859: a slot in each of the pair's two models they wear something of */
      if (!l && !room(0)) l = 1; if (!room(l)) continue; if (!l) nNear++; var at = []; if (w[0]) at.push([b0 + l, used[b0 + l]++, w[0]]); if (w[1]) at.push([b0 + 2 + l, used[b0 + 2 + l]++, w[1]]); if (at[1] && e.sp.model & 1) at.reverse();
      e.at = at; e.mi = at[0][0]; e.slot = at[0][1]; e.anim = null; e.gy = null; set.push(e); byId.set(e.sp.id, e); if (!st.born.has(e.sp.id)) st.born.set(e.sp.id, e.d > 60 ? st.uTime.value : -99); }
    for (var id of st.born.keys()) if (!byId.has(id)) st.born.delete(id);
    st.meshes.forEach(function (im, mi) { im.count = used[mi]; im.userData.ids = []; });
    for (var s = 0; s < set.length; s++) { var E = set[s], sp2 = E.sp;
      for (var h2 = 0; h2 < E.at.length; h2++) { var q2 = E.at[h2], n2 = q2[1], im2 = st.meshes[q2[0]], g = im2.geometry, put = function (n, c) { var A = g.getAttribute(n); if (c) A.setXYZ(n2, c[0], c[1], c[2]); else A.setXYZ(n2, -1, -1, -1); }; im2.userData.ids[n2] = h2 ? null : sp2.id;   // a second slot is the same person's: no id of its own
        put('aHead724', sp2.hair); put('aSkin724', sp2.skin); put('aTop724', sp2.top); put('aBot724', sp2.bot); put('aFeet724', sp2.feet); g.getAttribute('aFeet724').setW(n2, q2[2]); }
      if (sp2.kind !== 'walk') E.gy = E.p.lift ? feet859(E) : groundL(E.p, E.o, sp2.x, sp2.z) + pave859(E.p, E.o, sp2.x, sp2.z); else { var was = st.setById && st.setById.get(sp2.id); posNow(sp2, TMP); E.upT = pave859(E.p, E.o, TMP[0], TMP[1]); E.up = was && was.up != null ? was.up : E.upT; } animOf(E); }
    st.meshes.forEach(function (im) { var g = im.geometry; ['aSkin724', 'aTop724', 'aBot724', 'aHead724', 'aFeet724', 'aAnim724'].forEach(function (n) { g.getAttribute(n).needsUpdate = true; }); });
    st.set = set; st.setById = byId;
  }
  function animOf(E) {   // the clip a townsperson plays now: its own, or (held by her) a wave then stillness
    var sp = E.sp, M = st.models[sp.model]; if (!M) return; var r = st.rt.get(sp.id), clip = sp.clip, w = -sp.phase, rate = 1;
    if (r && r.hold) { var since = st.uTime.value - r.holdT, s9 = sp.kind === 'sit' ? (sp.clip === 'seat' ? 'seat' : 'sit') : null, wn = s9 ? s9 + 'wave' : 'wave', wv = M.clips[wn]; if (wv && since < wv.dur) { clip = wn; w = r.holdT; } else { clip = s9 || 'idle'; w = r.holdT; } }   /* 859: whoever sits waves from the seat */
    else if (sp.kind === 'walk') { rate = sp.v / (M.vWalk * sp.scale);
      if (W854.ON && r && r.k854 != null) {   /* 854: slowing, the walk plays slower from the frame it is on (never a jump); stopped to let someone by, it stands */
        var kq = r.k854 >= 0.95 ? 1 : Math.round(r.k854 * 5) / 5, T = st.uTime.value;
        if (kq < 0.2) { if (r.st854 == null) r.st854 = T; clip = 'idle'; w = r.st854; }
        else { r.st854 = null; var rn = rate * kq; if (r.ar854 == null) { r.ar854 = rate; r.aw854 = w; } if (rn !== r.ar854) { r.aw854 = T - (T - r.aw854) * r.ar854 / rn; r.ar854 = rn; } w = r.aw854; rate = rn; } } }
    var cl = M.clips[clip] || M.clips.idle; if (!cl) return; var key = clip + w + rate; if (E.anim === key) return; E.anim = key;
    for (var h = 0; h < E.at.length; h++) { var A = st.meshes[E.at[h][0]].geometry.getAttribute('aAnim724'); A.setXYZW(E.at[h][1], cl.f0, cl.n, cl.fps * rate, w); A.needsUpdate = true; }
  }
  /* 854 THE TOWNSFOLK SEE EACH OTHER AND GIVE WAY (Marth, Dec 2 2026: "the npc's walk into another. take note of gta 6 and their dynamic world"). Each drawn
     walker looks 3 s ahead at everyone drawn near it (this module's people, world-life790.js's walkers and the people standing at its stops, through its
     around854 door, and her when she is at their height) and gives way by world-life790.js's rules: head-on each steps aside a little over half the room
     (dead ahead, to the side the place keeps: left in Jamaica), catching up it steps out to pass or falls in behind, crossing the second one slows or
     waits, someone standing is walked round. It steps to the nearest spot clear of everyone near it, so stepping round one never steps into another,
     and back to its line only as far as the way stays clear (someone standing it has passed, until it is a body past);
     someone standing that it would reach before its step aside is out, it stops for (a walking line never stops: it slows as one); people more than
     W854.LEVEL m above or below it are on another level. Its step aside is a sideways offset on its own path (r.av854, eased); its slowing is time held back on its
     run (r.paused grows by the share it is slowed), so where it stands stays a function of the clock; a chain slows as one. A stand-off that lasts WAIT s
     ends with it turning back. At most 48 are drawn, so each reads the others directly. */
  var D854 = { px: 0, pz: 0, py: 0, hx: 0, hz: 0, vx: 0, vz: 0, sp: 1, look: 5, lo: 0, hi: 0, n: 0, cur: 0, stop: 0, q: 1, still: 0, follow: 9, id: '', keep: 1 }, S854 = { decides: 0, steps: 0, slows: 0, waits: 0, turns: 0, stops: 0, life: 0, asks: 0, ms: 0, pruned: 0 }, IV854 = new Float32Array(64), prune854 = 0, CH854 = [];   // CH854: this frame's slowed walking lines, one array kept (no garbage a frame)
  function con854(ox, oz, ux, uz, mv, oid, oy) {   // one other person, for the walker in D854
    var D = D854, W = W854, CL = W.CLEAR, RE = CL + W.STILL, dy = oy - D.py; if (dy > W.LEVEL || dy < -W.LEVEL) return;   // on another level (a road over a pool): not in its way
    var rx = ox - D.px, rz = oz - D.pz, d2 = rx * rx + rz * rz; if (d2 > D.look * D.look) return;
    var ahead = rx * D.hx + rz * D.hz; if (ahead < -0.8) return;   // well behind it: past
    var wx = ux - D.vx, wz = uz - D.vz, w2 = wx * wx + wz * wz, tc = w2 > 1e-4 ? -(rx * wx + rz * wz) / w2 : 0; tc = tc < 0 ? 0 : tc > W.T ? W.T : tc;
    var cx = rx + wx * tc, cz = rz + wz * tc, dm2 = cx * cx + cz * cz; if (dm2 >= RE * RE) return;   // they pass clear, even of the most it would step aside
    var vj = Math.sqrt(ux * ux + uz * uz); if (vj <= 0.05) mv = false;   // a walker stopped (letting someone by) is walked round like anyone standing
    if (ahead < -0.2) { if (!mv) { D.still = 1; if (D.n < 32) { var lb = -cx * D.hz + cz * D.hx; IV854[2 * D.n] = lb - CL; IV854[2 * D.n + 1] = lb + CL; D.n++; } } return; }   // just behind it: someone standing it has passed, kept clear of until it is a body past; someone moving behind passes it
    var cosA = mv ? (ux * D.hx + uz * D.hz) / vj : 0, inway = dm2 < CL * CL;
    if (mv && cosA > -0.5 && cosA < 0.5) { if (inway) { var aj = -(rx * ux + rz * uz) / vj; if (ahead > aj || (ahead === aj && D.id > oid)) { D.q = Math.min(D.q, d2 < 2.6 ? 0 : W.SLOW); S854.waits++; } } return; }
    var lr = -cx * D.hz + cz * D.hx, al = lr < 0 ? -lr : lr;
    if (mv && cosA <= -0.5 && al < CL) { var c = 0.55 * CL + 0.45 * al; if (al > 0.04 ? lr > 0 : D.keep < 0) { if (lr - c < D.hi) D.hi = lr - c; } else if (lr + c > D.lo) D.lo = lr + c; }   // head-on: a little over half the room each
    else if (D.n < 32) { IV854[2 * D.n] = lr - CL; IV854[2 * D.n + 1] = lr + CL; D.n++; }   // anyone else: it keeps CLEAR of where they will be
    if (!mv && ahead > 0 && ahead < 1.5 && Math.abs(lr - D.cur) < 0.55) D.stop = 1;   // someone standing, reached before its step aside is out
    if (inway) { if (!mv) D.still = 1; else if (cosA >= 0.5) { var vf = (ux * D.hx + uz * D.hz) / D.sp; if (vf < D.follow) D.follow = vf; }
      if (d2 < 1 && dm2 < 0.25) D.q = Math.min(D.q, 0.3); }
  }
  function free854(lo, hi, n, pref, cur) {   // as world-life790.js's: where to step from where it is (cur), back to its own line only as far as the way stays clear; NaN when nowhere is free
    var x0 = cur < lo ? lo : cur > hi ? hi : cur, a = lo, b = hi, best = NaN, bd = 1e9, c, k, s, e, x, d;
    for (k = 0; k < n; k++) { s = IV854[2 * k]; e = IV854[2 * k + 1]; if (x0 > s + 1e-3 && x0 < e - 1e-3) break; if (e <= x0 + 1e-3) { if (e > a) a = e; } else if (s < b) b = s; }
    if (k === n) return 0 < a ? a : 0 > b ? b : 0;   // where it is is clear: back toward its line only as far as the way stays clear (never through anyone's room)
    for (c = 0; c < 2 * n + 2; c++) { x = c < 2 * n ? IV854[c] : c === 2 * n ? lo : hi; if (x < lo || x > hi) continue;   // in someone's room: out by the shortest way
      for (k = 0; k < n; k++) if (x > IV854[2 * k] + 1e-3 && x < IV854[2 * k + 1] - 1e-3) break;
      if (k < n) continue; d = x - x0; d = d < 0 ? -d : d; if (d < bd - 1e-3 || (d < bd + 1e-3 && x * pref > best * pref)) { best = x; bd = d; } }
    return best;
  }
  function left854(p) { if (p.left854 == null) { var L7 = window.WFR_LIFE790; p.left854 = L7 && L7.keepsLeft ? !!L7.keepsLeft(p.lat, p.lon) : p.folk === 'jm'; } return p.left854; }   // the side its country keeps: world-life790.js's own table, so both modules pick the same side
  function life854(x, z, vx, vz, mv, y) { con854(x, z, vx, vz, mv === 1, '', y); S854.life++; }   // world-life790.js's people, from its grid
  function see854(dt) {
    var t0 = performance.now(), set = st.set, n = set.length, S = X.S, L7 = window.WFR_LIFE790, W = W854, D = D854, a, b, E, F, r, sp, k, chains = CH854; chains.length = 0;
    for (a = 0; a < n; a++) { E = set[a]; sp = E.sp; if (sp.kind !== 'walk' || sp.cross || E.bx == null) continue; r = rtOf(sp.id); r.seen = st.uTime.value; if (r.hold) continue;
      D.px = E.bx; D.pz = E.bz; D.hx = Math.sin(E.yw); D.hz = Math.cos(E.yw); D.sp = sp.v; D.vx = D.hx * sp.v; D.vz = D.hz * sp.v; D.look = Math.min(9, W.T * sp.v + 1.2);
      D.lo = -W.STILL; D.hi = W.STILL; D.n = 0; D.stop = 0; D.cur = (E.fwd ? -1 : 1) * (r.av854 || 0); D.py = E.wy0; D.q = 1; D.still = 0; D.follow = 9; D.id = sp.id; D.keep = left854(E.p) ? -1 : 1;   // cur: where it has stepped to (own-right m)
      for (b = 0; b < n; b++) { if (b === a) continue; F = set[b]; if (F.bx == null || (sp.chain && F.sp.chain === sp.chain)) continue;   // a chain's own hands are not in its way
        var fw = F.sp.kind === 'walk' && !F.sp.cross, rf = fw ? st.rt.get(F.sp.id) : null, kf = rf && rf.k854 != null ? rf.k854 : 1, held = rf && rf.hold;
        con854(F.bx, F.bz, fw && !held ? Math.sin(F.yw) * F.sp.v * kf : 0, fw && !held ? Math.cos(F.yw) * F.sp.v * kf : 0, fw && !held, F.sp.id, F.wy0); }
      if (L7 && L7.around854) { S854.asks++; L7.around854(D.px + D.hx * 2.5, D.pz + D.hz * 2.5, D.look, life854); }   // asks: the door used (life: the street's people it found near)
      if (S && S.pos && Math.abs(S.pos.y - E.wy0) < 2.2) con854(S.pos.x, S.pos.z, 0, 0, false, '', D.py);   // her, at their height (judged here, her own way): walked round, waited for
      var lim = D.still ? W.STILL : W.LAT, lo = D.lo < -lim ? -lim : D.lo, hi = D.hi > lim ? lim : D.hi, want = lo <= hi ? free854(lo, hi, D.n, D.keep, D.cur) : NaN;
      if (want !== want) { want = lo > hi ? (lo + hi) / 2 : D.cur < lo ? lo : D.cur > hi ? hi : D.cur; D.q = Math.min(D.q, D.follow < 9 ? Math.max(0, D.follow * 0.95) : W.SLOW); }   // no room to step round: fall in behind, or slow
      if (D.stop && !sp.chain) { D.q = 0; S854.stops++; }   // a walking line never stops for one: it walks round, and slows as one
      r.w854 = E.fwd ? -want : want; r.q854 = D.q; S854.decides++; if (want) S854.steps++; if (D.q < 1) S854.slows++; }   // own-right metres to its side (+ is its path's left going forward)
    /* each eases toward what it decided; slowing holds its clock back (a chain by its slowest hand) */
    for (a = 0; a < n; a++) { E = set[a]; sp = E.sp; if (sp.kind !== 'walk' || sp.cross) continue; r = st.rt.get(sp.id); if (!r || r.hold) continue;
      var q = r.q854 == null ? 1 : r.q854; k = r.k854 == null ? 1 : r.k854; k += (q - k) * Math.min(1, dt * (q < k ? 5 : 2)); if (k > 0.999) k = 1; r.k854 = k;
      var aw = r.av854 || 0, dw = ((r.w854 || 0) - aw) * Math.min(1, dt * 4), lim2 = W.LAT_V * dt; r.av854 = aw + (dw > lim2 ? lim2 : dw < -lim2 ? -lim2 : dw);
      if (sp.chain) { if (k < sp.chain.kMin) sp.chain.kMin = k; if (chains.indexOf(sp.chain) < 0) chains.push(sp.chain); } else if (k < 1) r.paused += (1 - k) * dt;
      if (q < 0.2 && k < 0.2 && !sp.chain) { r.wait854 = (r.wait854 || 0) + dt; if (r.wait854 > W.WAIT) {   // a stand-off: it turns back where it stands (its run's clock mirrored)
          var tt = st.uTime.value - r.paused, u = ((sp.s0 + sp.v * tt) % (2 * sp.L) + 2 * sp.L) % (2 * sp.L); sp.s0 += 2 * sp.L - 2 * u; r.wait854 = 0; r.q854 = 1; r.k854 = 1; S854.turns++; } } else r.wait854 = 0; }
    for (a = 0; a < chains.length; a++) { var ch = chains[a]; if (ch.kMin < 1) ch.paused += (1 - ch.kMin) * dt; ch.kMin = 1; }
    if ((prune854 += dt) > 10) { prune854 = 0; var now = st.uTime.value; st.rt.forEach(function (v, id) { if (!v.hold && v.seen != null && now - v.seen > 30) { st.rt.delete(id); S854.pruned++; } }); }   // the runs of those long out of sight
    S854.ms += performance.now() - t0;
  }
  function draw(dt) {
    var S = X.S, t = st.uTime.value, s, E, sp, r, W9 = window.WFR_WONDERS859;
    for (s = 0; s < st.set.length; s++) { E = st.set[s]; sp = E.sp; r = st.rt.get(sp.id);   /* 854: first where each one walks on its own line, then who gives way, then each is placed */
      if (r && r.hold && r.release && t > r.release) { r.hold = false; r.release = 0; }
      if (r && r.hold && sp.kind === 'walk') { if (sp.chain && W854.ON) sp.chain.paused += dt; else r.paused += dt; }   // the chain waits with the one she talks to
      if (W854.ON && sp.cross) { E.bx = E.wx; E.bz = E.wz; E.wy0 = E.wy; E.ux854 = 0; E.uz854 = 0; }   // a Scramble crosser never steps aside: its own line is where it was drawn a frame ago, so its light is asked once a frame (729's crossPos), not twice
      else if (W854.ON) { posNow(sp, TMP); if (E.up !== E.upT) { var d9 = E.upT - E.up, m9 = 1.5 * (dt || 0); E.up = d9 > m9 ? E.up + m9 : d9 < -m9 ? E.up - m9 : E.upT; } /* 859: a kerb is a step */ var gy0 = E.gy != null ? E.gy : groundL(E.p, E.o, TMP[0], TMP[1]) + (E.up || 0); toWorld(E.o, TMP[0], gy0, TMP[1], W4); E.bx = W4[0]; E.by = gy0; E.bz = W4[2]; E.yw = TMP[2] + W4[3]; E.fwd = TMP[3]; E.wy0 = W4[1];
        var vk = sp.kind === 'walk' && !sp.cross && !(r && r.hold) ? sp.v * (r && r.k854 != null ? r.k854 : 1) : 0; E.ux854 = Math.sin(E.yw) * vk; E.uz854 = Math.cos(E.yw) * vk; } }   // its pace on its own line, for world-life790.js (each854)
    if (W854.ON) see854(dt || 0);
    for (s = 0; s < st.set.length; s++) { E = st.set[s]; sp = E.sp; r = st.rt.get(sp.id); var ex = r && r.av854 ? r.av854 : 0;
      posNow(sp, TMP, ex); var gy = E.gy != null ? E.gy : (ex > 0.04 || ex < -0.04 || E.by == null) ? groundL(E.p, E.o, TMP[0], TMP[1]) + (E.up || 0) : E.by; toWorld(E.o, TMP[0], gy, TMP[1], W4);
      var yaw = TMP[2] + W4[3];
      if (r && r.hold && sp.clip !== 'seat') { var want = Math.atan2(S.pos.x - W4[0], S.pos.z - W4[2]); r.yaw = r.yaw == null ? yaw : r.yaw + Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)) * Math.min(1, dt * 6); yaw = r.yaw; } else if (r) r.yaw = null;
      animOf(E);
      var b = st.born.get(sp.id), gr = b > 0 ? Math.min(1, (t - b) / C.GROW) : 1, sc = W9 && W9.hidden(W4[0], W4[1] + 1, W4[2]) ? 0 : sp.scale * (gr * gr * (3 - 2 * gr)) /* 859: nobody shines through a pyramid */, cy = Math.cos(yaw) * sc, sy = Math.sin(yaw) * sc;
      for (var h = 0; h < E.at.length; h++) { var A = st.meshes[E.at[h][0]].instanceMatrix.array, o = E.at[h][1] * 16;
      A[o] = cy; A[o + 1] = 0; A[o + 2] = -sy; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = sc; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = sy; A[o + 9] = 0; A[o + 10] = cy; A[o + 11] = 0; A[o + 12] = W4[0]; A[o + 13] = W4[1]; A[o + 14] = W4[2]; A[o + 15] = 1; }
      E.wx = W4[0]; E.wy = W4[1]; E.wz = W4[2]; }
    for (var i = 0; i < st.meshes.length; i++) if (st.meshes[i].count) st.meshes[i].instanceMatrix.needsUpdate = true;
  }
  function tick(dt) {
    if (!st.inited || !st.enabled) return; var t0 = performance.now();
    try {
      st.uTime.value += dt || 0;
      if (!st.featHooked && (st.featPoll -= dt) <= 0) { st.featPoll = 2; hookFeatures(); }
      var acts = []; if (st.ready && X.S && X.S.pos) for (var i = 0; i < st.places.length; i++) { var p = st.places[i], o = originOf(p); if (o) acts.push({ p: p, o: o }); }
      var ids = acts.map(function (a) { return a.p.id; }).join(',');
      if (!acts.length) { if (st.set.length) { st.set = []; st.setById = new Map(); st.meshes.forEach(function (im) { im.count = 0; }); } st.activeIds = []; st.lastActive = ''; }
      else {
        st.root.layers.enable(0); for (var m = 0; m < st.meshes.length; m++) { st.meshes[m].layers.enable(0); st.meshes[m].layers.enable(C.LAYER); }   // a far place's visit turns layer 0 off on whatever is far from her at its entry; the people are where she is
        if (ids !== st.lastActive) { st.lastActive = ids; st.refreshT = 0; } st.activeIds = acts.map(function (a) { return a.p.id; });
        if ((st.refreshT -= dt) <= 0) { st.refreshT = C.REFRESH; refresh(acts); }
        draw(dt || 0);
      }
    } catch (e) { st.fault = 'tick: ' + (e && e.message || e); st.enabled = false; st.meshes.forEach(function (im) { im.count = 0; }); }   // a fault takes the people away, never the game
    var ms = performance.now() - t0; st.ms.push(ms); if (st.ms.length > 600) st.ms.shift(); if (ms > st.msMax) st.msMax = ms;
    if (st.programsAfter == null && st.ready && X.renderer) st.programsAfter = X.renderer.info.programs.length;
  }

  /* ---------- 6. 724a: the 💬 near anyone (after hermits, signs and mentors: the page asks only when none of those has the button) ---------- */
  function distTo(tg) { var S = X.S;
    if (tg.kind === 'town') { var e = st.setById.get(tg.id); if (!e || e.wx == null) return 1e9; return Math.abs(S.pos.y - e.wy) > 4 ? 1e9 : Math.hypot(S.pos.x - e.wx, S.pos.z - e.wz); }
    var v = tg.g.getWorldPosition(new X.THREE.Vector3()); return Math.hypot(S.pos.x - v.x, S.pos.z - v.z); }
  function near(S) {
    if (!st.inited || !S || S.mode !== 'walk' || S.talking || S.inside) { st.target = null; return null; }
    var hold = st.target && distTo(st.target) < C.HIDE ? st.target : null, best = null, bd = C.SHOW, out = !!(X.TR && X.TR.on), bi = -1, h8; if (hold && !out) return hold;
    var inn = !!(out && window.WFR_INTERIORS729 && WFR_INTERIORS729.k1 && WFR_INTERIORS729.k1()); if (inn && hold && (h8 = st.setById.get(hold.id)) && h8.p.first) hold = null;   /* 859: in a shop the neighbours are on the far side of its wall: the shop's own people answer */
    for (var s = 0; s < st.set.length; s++) { var e = st.set[s]; if (e.wx == null || (inn && e.p.first)) continue; var d = Math.hypot(S.pos.x - e.wx, S.pos.z - e.wz), q8 = e.p.first && d < C.SHOW ? d - C.SHOW : d; if (q8 < bd && Math.abs(S.pos.y - e.wy) < 4) { bd = q8; bi = s; } }
    if (hold && !(bd < 0 && st.set[bi].sp.id !== hold.id)) return hold;   /* 859, out in the world: of two people within reach the neighbour who may have an errand (bd under 0), even from a passer-by she stood beside first */
    if (bi >= 0) best = { kind: 'town', id: st.set[bi].sp.id };
    if (X.near676 && !out) {   /* 859: the villagers stand at island coordinates: out in the world those are somebody else's street */ var L = X.near676(C.SHOW) || []; for (var k = 0; k < L.length; k++) { var tg = { kind: 'island', g: L[k].g }, dd = distTo(tg); if (dd < bd) { bd = dd; best = tg; } } }
    st.target = best; return best;
  }
  function islandName(g) { var n = (g.userData && (g.userData.name || g.userData.who)) || g.name || ''; n = String(n).split(':').pop(); return n && !/^(group|object3d|mesh)$/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : 'A villager'; }
  var ISLAND_LINES = ['Oh! Hello, little one.', 'You fly so well these days.', 'The nest is looking strong.'];   // DRAFT (724b will say the last thing she did for them)
  function talk(tg, lines, done) {   // lines (optional, 720): another module's words in place of the person's own line; they still turn to her
    if (!st.inited || !tg || !X.say) return false; var S = X.S, crow = !!(S.lessons && S.lessons.crow), who, text;
    if (tg.kind === 'town') { var e = st.setById.get(tg.id); if (!e) return false; var sp = e.sp, r = rtOf(sp.id); r.hold = true; r.holdT = st.uTime.value; r.release = 0;
      who = crow ? '💬 ' + sp.name + ', ' + sp.title : '💬'; text = crow ? sp.line : sp.emoji + ' ♪';
      st.talks++; st.lastTalk = { id: sp.id, who: lines ? lines[0][0] : who, text: lines ? lines[0][1] : text };
      X.say(lines || [[who, text]], function () { r.release = st.uTime.value + 2.5; if (done) done(); }, { pos: new X.THREE.Vector3(e.wx, e.wy, e.wz), name: crow ? sp.name : '', role: sp.title || '', top: sp.kind !== 'sit' ? 1.7 : sp.clip === 'seat' ? 1.3 : 0.9 }); return true; }   /* 782 (6): who is speaking, for the shot and the name card */
    var g = tg.g, v = g.getWorldPosition(new X.THREE.Vector3()); if (g.parent === X.scene) g.rotation.y = Math.atan2(S.pos.x - v.x, S.pos.z - v.z);
    var nm = islandName(g); who = crow ? '💬 ' + nm : '💬'; text = crow ? ISLAND_LINES[hash(nm) % ISLAND_LINES.length] : '👋 ♪'; st.talks++; st.lastTalk = { island: nm, who: lines ? lines[0][0] : who, text: lines ? lines[0][1] : text };
    X.say(lines || [[who, text]], done, { g: g, name: crow && nm !== 'A villager' ? nm : '', villager: true }); return true;   /* 782 (6) */
  }

  /* ---------- 6b. the doors world-quests.js (720 + 724c) reads: who someone is, where they stand NOW, their neighbours in the same place ---------- */
  function spawnOf(id) { id = String(id); var k = id.lastIndexOf(':'); if (k < 0) return null; var p = st.byId[id.slice(0, k)]; if (!p) return null; ensureSpawns(p); var sp = p.spawns[+id.slice(k + 1)]; return sp && sp.id === id ? { p: p, sp: sp } : null; }
  function who(tg) {
    if (!tg) return null; if (tg.kind === 'island') return { island: true, g: tg.g, name: islandName(tg.g) };
    var q = spawnOf(tg.kind === 'town' ? tg.id : tg); if (!q) return null; var sp = q.sp; return { id: sp.id, name: sp.name, title: sp.title, role: sp.role, kind: sp.kind, place: q.p.id, placeName: q.p.name, folk: q.p.folk || 'jm' }; }
  var LT2 = [0, 0, 0], LW4 = [0, 0, 0, 0];
  function locate(id, out) {   // the person's feet in the world now (drawn: as drawn; else from the place's frame), or null when the place is not where she is
    var e = st.setById.get(id); if (e && e.wx != null) { out.x = e.wx; out.y = e.wy; out.z = e.wz; return out; }
    var q = spawnOf(id); if (!q) return null; var o = originOf(q.p); if (!o) return null; posNow(q.sp, LT2); toWorld(o, LT2[0], groundL(q.p, o, LT2[0], LT2[1]), LT2[1], LW4); out.x = LW4[0]; out.y = LW4[1]; out.z = LW4[2]; return out; }
  function peers(id, d0, d1) {   // the people of the same place who stand still, d0..d1 m from this one (in the place's own metres), nearest first: the same list every visit
    var q = spawnOf(id); if (!q) return []; var a = q.sp, out = [];
    q.p.spawns.forEach(function (sp) { if (sp === a || sp.gone || sp.kind === 'walk' || sp.role === 'swimmer') return; var d = Math.hypot(sp.x - a.x, sp.z - a.z); if (d >= d0 && d <= d1) out.push({ id: sp.id, d: d, name: sp.name, title: sp.title, role: sp.role }); });
    return out.sort(function (x, y) { return x.d - y.d || (x.id < y.id ? -1 : 1); }); }
  function each(fn) { for (var s = 0; s < st.set.length; s++) { var e = st.set[s]; if (e.wx != null) fn(e.sp.id, e.wx, e.wy, e.wz, e.sp); } }   // every drawn person, no allocation
  function each854(fn) { for (var s = 0; s < st.set.length; s++) { var e = st.set[s]; if (e.bx != null) fn(e.bx, e.bz, e.ux854 || 0, e.uz854 || 0, e.wy0); } }   // 854: every drawn person on their own line (no sidestep) and their pace, for world-life790.js

  /* ---------- 7. the bench's reads (guards only) ---------- */
  function drawn() {   // what SHIPS: every drawn person read back from the instance buffers
    var out = []; st.meshes.forEach(function (im) { var A = im.instanceMatrix.array, g = im.geometry, S3 = g.getAttribute('aSkin724'), T3 = g.getAttribute('aTop724'), N3 = g.getAttribute('aAnim724');
      for (var i = 0; i < im.count; i++) { if (im.userData.ids[i] == null) continue; var o = i * 16, sc = Math.hypot(A[o], A[o + 1], A[o + 2]); out.push({ id: im.userData.ids[i], mesh: im.name, x: A[o + 12], y: A[o + 13], z: A[o + 14], yaw: Math.atan2(A[o + 8], A[o + 10]), s: sc,
        skin: [S3.getX(i), S3.getY(i), S3.getZ(i)].map(function (v) { return +v.toFixed(3); }), top: [T3.getX(i), T3.getY(i), T3.getZ(i)].map(function (v) { return +v.toFixed(3); }), f0: N3.getX(i) }); } });
    return out; }
  function peek() {
    var draws = 0, tris = 0; st.meshes.forEach(function (im) { if (im.count && im.visible) { draws++; var b = st.models[im.userData.m], F4 = im.geometry.getAttribute('aFeet724'); for (var i = 0; b && i < im.count; i++) for (var k = 0; k < 4; k++) if (F4.getW(i) & (1 << k)) tris += b.worn[im.userData.lod][k]; } });   // the triangles of what is worn
    var ms = st.ms.slice().sort(function (a, b) { return a - b; });
    return { inited: st.inited, ready: st.ready, enabled: st.enabled, fault: st.fault, bakeErr: st.bakeErr, bakeMs: Math.round(st.bakeMs), active: st.activeIds.slice(), set: st.set.length,
      near: st.set.filter(function (e) { return e.at[0][0] % 2 === 0; }).length, draws: draws, tris: tris,
      programsInit: st.programsInit, programsAfter: st.programsAfter, programs: X && X.renderer ? X.renderer.info.programs.length : null, vatPrograms: X && X.renderer ? X.renderer.info.programs.filter(function (q) { return /userData.u724/.test(q.cacheKey || ''); }).length : null,
      ms: { n: ms.length, mean: ms.length ? +(ms.reduce(function (s, v) { return s + v; }, 0) / ms.length).toFixed(4) : null, med: ms.length ? +ms[ms.length >> 1].toFixed(3) : null, p95: ms.length ? +ms[Math.floor(ms.length * 0.95)].toFixed(3) : null, max: +st.msMax.toFixed(3) },
      way854: { on: W854.ON, decides: S854.decides, steps: S854.steps, slows: S854.slows, waits: S854.waits, turns: S854.turns, stops: S854.stops, life: S854.life, asks: S854.asks, pruned: S854.pruned, rt: st.rt.size, ms: +S854.ms.toFixed(1) },
      talks: st.talks, lastTalk: st.lastTalk || null, target: st.target ? (st.target.kind === 'town' ? st.target.id : 'island:' + islandName(st.target.g)) : null,
      places: st.places.map(function (p) { return { id: p.id, n: p.spawns ? p.spawns.length : null, sig: p.sig || null }; }), featHooked: st.featHooked, featTiles: st.featTiles, featFault: st.featFault,
      models: st.models.map(function (b) { return b ? { name: b.name, V: b.V, trisNear: b.trisNear, trisFar: b.trisFar, frames: b.frames, tex: [b.W, b.rows], texKB: Math.round(b.texBytes / 1024), vWalk: +b.vWalk.toFixed(3), sat: b.sat, farWhole: b.farWhole, worn: b.worn, standMinY: b.standMinY } : null; }),
      held859: st.models.reduce(function (n, b) { return n + (b && b.tex.image.data ? b.tex.image.data.byteLength : 0); }, 0), freed859: st.freed859, lost859: st.lost859,   /* 859: bytes of the pictures the page still holds, and has let go */
      root: st.root ? { inScene: st.root.parent === X.scene, index: X.scene.children.indexOf(st.root), layers: st.meshes.map(function (im) { return im.layers.mask; }) } : null };
  }
  function testPerson(x, z, yaw) {   // a SETUP door for the guard: one townsperson standing at world x, z on the island (null clears it)
    dropPlace('guard724'); if (x == null) return null;
    return addPlace({ id: 'guard724', name: 'guard', world: true, lat: 0, lon: 0, build: function (p, r) { person(p, r, { role: 'local', x: x, z: z, yaw: yaw || 0, clip: 'idle' }); } });
  }
  function rebuild(id) { var p = st.byId[id]; if (p) { p.spawns = null; p.grid = null; if (p.settled) p.settle = true; st.refreshT = 0; } }   // the bench's revisit: generate the place again from its id

  return { C: C, init: init, tick: tick, near: near, talk: talk, who: who, locate: locate, peers: peers, each: each, each854: each854, addPlace: addPlace, dropPlace: dropPlace, featureTile: featureTile, featureDrop: featureDrop,
    peek: peek, drawn: drawn, resetMs: function () { st.ms = []; st.msMax = 0; }, reset854: function () { for (var k in S854) S854[k] = 0; }, testPerson: testPerson, rebuild: rebuild, settle859: settle859, at859: function (sp, s) { return at(sp, s); }, roster: function (id) { var p = st.byId[id]; if (!p) return null; ensureSpawns(p); return { n: p.spawns.length, sig: p.sig }; },
    set enabled(v) { st.enabled = !!v; if (!v) st.meshes.forEach(function (im) { im.count = 0; }); st.refreshT = 0; }, get enabled() { return st.enabled; } };
})();
