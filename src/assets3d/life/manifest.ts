// 由 `node tools/blender/check.mjs --manifest` 從 public/models/life/*.glb 產生（build.sh life 會跑），不要手改。
// tris＝實際三角面數；lod1＝<Node>_LOD1 的三角面數（沒有 LOD 的是 null）；clips＝clip 名稱 → 長度（秒）。
export const LIFE_MANIFEST = {
  "packs": {
    "ships": {
      "url": "/models/life/ships.glb",
      "sizeKB": 258.7
    },
    "creatures": {
      "url": "/models/life/creatures.glb",
      "sizeKB": 161.8
    },
    "locals": {
      "url": "/models/life/locals.glb",
      "sizeKB": 102.8
    },
    "iris-parts": {
      "url": "/models/life/iris-parts.glb",
      "sizeKB": 66
    }
  },
  "nodes": {
    "Hauler": {
      "kind": "hauler",
      "pack": "ships",
      "tris": 8376,
      "lod1": 236,
      "meshes": 7,
      "clips": {
        "Hauler.cruise": 4,
        "Hauler.flash": 1
      }
    },
    "Scout": {
      "kind": "scout",
      "pack": "ships",
      "tris": 3764,
      "lod1": 204,
      "meshes": 5,
      "clips": {
        "Scout.cruise": 1,
        "Scout.flash": 1,
        "Scout.roll": 0.79
      }
    },
    "Tender": {
      "kind": "tender",
      "pack": "ships",
      "tris": 8744,
      "lod1": 412,
      "meshes": 4,
      "clips": {
        "Tender.cruise": 6,
        "Tender.flash": 1
      }
    },
    "Ark": {
      "kind": "ark",
      "pack": "ships",
      "tris": 6124,
      "lod1": 556,
      "meshes": 3,
      "clips": {
        "Ark.cruise": 4
      }
    },
    "Whale": {
      "kind": "whale",
      "pack": "creatures",
      "tris": 6116,
      "lod1": 756,
      "meshes": 10,
      "clips": {
        "Whale.swim": 6,
        "Whale.sing": 4,
        "Whale.turn": 1.17
      }
    },
    "Jelly": {
      "kind": "jelly",
      "pack": "creatures",
      "tris": 1400,
      "lod1": 178,
      "meshes": 19,
      "clips": {
        "Jelly.pulse": 3,
        "Jelly.startle": 0.5
      }
    },
    "Pip": {
      "kind": "pip",
      "pack": "creatures",
      "tris": 1264,
      "lod1": null,
      "meshes": 2,
      "clips": {
        "Pip.hover": 2,
        "Pip.peek": 1.21,
        "Pip.dash": 0.42
      }
    },
    "SurveyDrone": {
      "kind": "survey-drone",
      "pack": "locals",
      "tris": 1240,
      "lod1": null,
      "meshes": 3,
      "clips": {
        "SurveyDrone.scan": 2
      }
    },
    "SyncShuttle": {
      "kind": "sync-shuttle",
      "pack": "locals",
      "tris": 1136,
      "lod1": null,
      "meshes": 1,
      "clips": {}
    },
    "LanternFerry": {
      "kind": "lantern-ferry",
      "pack": "locals",
      "tris": 848,
      "lod1": null,
      "meshes": 1,
      "clips": {}
    },
    "RingButler": {
      "kind": "ring-butler",
      "pack": "locals",
      "tris": 720,
      "lod1": null,
      "meshes": 1,
      "clips": {}
    },
    "LedgerFreighter": {
      "kind": "ledger-freighter",
      "pack": "locals",
      "tris": 948,
      "lod1": null,
      "meshes": 1,
      "clips": {}
    },
    "ExhibitBuoy": {
      "kind": "exhibit-buoy",
      "pack": "locals",
      "tris": 708,
      "lod1": null,
      "meshes": 2,
      "clips": {
        "ExhibitBuoy.turn": 3
      }
    },
    "PadTug": {
      "kind": "pad-tug",
      "pack": "ships",
      "tris": 5479,
      "lod1": null,
      "meshes": 1,
      "clips": {}
    },
    "RockMiner": {
      "kind": "rock-miner",
      "pack": "locals",
      "tris": 684,
      "lod1": null,
      "meshes": 2,
      "clips": {
        "RockMiner.drill": 1
      }
    },
    "DockHand": {
      "kind": "dock-hand",
      "pack": "locals",
      "tris": 5643,
      "lod1": null,
      "meshes": 3,
      "clips": {
        "DockHand.wave": 1.58
      }
    }
  },
  "parts": {
    "Part_thruster_ion-twin_L": {
      "slot": "thruster",
      "id": "ion-twin",
      "tris": 240,
      "materials": [
        "Gunmetal",
        "Nacelle",
        "GlowThruster_ion-twin_L"
      ]
    },
    "Part_thruster_ion-twin_R": {
      "slot": "thruster",
      "id": "ion-twin",
      "tris": 240,
      "materials": [
        "Gunmetal",
        "Nacelle",
        "GlowThruster_ion-twin_R"
      ]
    },
    "Part_thruster_ramjet_L": {
      "slot": "thruster",
      "id": "ramjet",
      "tris": 440,
      "materials": [
        "Hull",
        "Gunmetal",
        "GlowThruster_ramjet_L"
      ]
    },
    "Part_thruster_ramjet_R": {
      "slot": "thruster",
      "id": "ramjet",
      "tris": 440,
      "materials": [
        "Hull",
        "Gunmetal",
        "GlowThruster_ramjet_R"
      ]
    },
    "Part_thruster_warp-coil_L": {
      "slot": "thruster",
      "id": "warp-coil",
      "tris": 580,
      "materials": [
        "Nacelle",
        "Gunmetal",
        "GlowThruster_warp-coil_L"
      ]
    },
    "Part_thruster_warp-coil_R": {
      "slot": "thruster",
      "id": "warp-coil",
      "tris": 580,
      "materials": [
        "Nacelle",
        "Gunmetal",
        "GlowThruster_warp-coil_R"
      ]
    },
    "Part_antenna_dish": {
      "slot": "antenna",
      "id": "dish",
      "tris": 392,
      "materials": [
        "Gunmetal",
        "Hull",
        "GlowAntenna_dish"
      ]
    },
    "Part_antenna_twin-whip": {
      "slot": "antenna",
      "id": "twin-whip",
      "tris": 220,
      "materials": [
        "Gunmetal",
        "Hull",
        "GlowAntenna_twin-whip"
      ]
    },
    "Part_antenna_halo": {
      "slot": "antenna",
      "id": "halo",
      "tris": 448,
      "materials": [
        "GlowAntenna_halo"
      ]
    },
    "Part_wing_delta_L": {
      "slot": "wing",
      "id": "delta",
      "tris": 48,
      "materials": [
        "Wing",
        "Gunmetal"
      ]
    },
    "Part_wing_delta_R": {
      "slot": "wing",
      "id": "delta",
      "tris": 48,
      "materials": [
        "Wing",
        "Gunmetal"
      ]
    },
    "Part_wing_solar_L": {
      "slot": "wing",
      "id": "solar",
      "tris": 168,
      "materials": [
        "Wing",
        "Gunmetal",
        "Hull"
      ]
    },
    "Part_wing_solar_R": {
      "slot": "wing",
      "id": "solar",
      "tris": 168,
      "materials": [
        "Wing",
        "Gunmetal",
        "Hull"
      ]
    },
    "Part_wing_fin_L": {
      "slot": "wing",
      "id": "fin",
      "tris": 44,
      "materials": [
        "Wing",
        "Gunmetal"
      ]
    },
    "Part_wing_fin_R": {
      "slot": "wing",
      "id": "fin",
      "tris": 44,
      "materials": [
        "Wing",
        "Gunmetal"
      ]
    },
    "Part_charm_flag": {
      "slot": "charm",
      "id": "flag",
      "tris": 120,
      "materials": [
        "Gunmetal",
        "Wing",
        "GlowCharm_flag"
      ]
    },
    "Part_charm_pip": {
      "slot": "charm",
      "id": "pip",
      "tris": 512,
      "materials": [
        "PipSkin",
        "Gunmetal",
        "GlowCharm_pip"
      ]
    },
    "Part_charm_crown": {
      "slot": "charm",
      "id": "crown",
      "tris": 336,
      "materials": [
        "Gunmetal",
        "GlowCrown"
      ]
    }
  }
} as const
