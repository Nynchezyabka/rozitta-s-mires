import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { DoorOpen } from "lucide-react";
import { POTAGER_BEDS, gardenDriftInstances, visibleGardenCopies, roomPlantings, HABITATS, LAYERS, ROOM_EMPTY, ROOM_NAMES, ROOM_ORDER, type GardenPlant, type Room } from "@/lib/garden";
import potagerBg from "@/assets/potager.webp";
import chard from "@/assets/potager-chard.webp";
import artichoke from "@/assets/potager-artichoke.webp";
import kale from "@/assets/potager-kale.webp";
import herbs from "@/assets/potager-herbs.webp";
import calendula from "@/assets/potager-calendula.webp";
import strawberry from "@/assets/potager-strawberry.webp";
import landscape from "@/assets/garden-woodland.webp";
import lily from "@/assets/pond-lily.webp";
import lily2 from "@/assets/pond-lily2.webp";
import kiwi from "@/assets/plant-kiwi.webp";
import romanesco from "@/assets/plant-romanesco.webp";
import eryngium from "@/assets/plant-eryngium.webp";
import veggie from "@/assets/plant-veggie.webp";
import chrysanthemum from "@/assets/plant-chrysanthemum.webp";
import peony from "@/assets/plant-peony.webp";
import mushroom from "@/assets/garden-mushroom.png";
import fern from "@/assets/garden-fern.png";
import copperFern from "@/assets/garden-copper-fern.png";
import ajuga from "@/assets/garden-ajuga.png";
import veronica from "@/assets/garden-veronica.png";
import moneywort from "@/assets/garden-moneywort.png";
import dogwood from "@/assets/garden-dogwood.png";
import hosta from "@/assets/garden-hosta.png";
import frog from "@/assets/garden-frog.png";
import { sfx } from "@/lib/rozitta";
import gl_leucadendron from "@/assets/gl-leucadendron.webp";
import gl_chrysanthemum from "@/assets/gl-chrysanthemum.webp";
import gl_ficus from "@/assets/gl-ficus.webp";
import gl_lemon from "@/assets/gl-lemon.webp";
import gl_asparagus from "@/assets/gl-asparagus.webp";
import gl_succulents from "@/assets/gl-succulents.webp";
import gl_gull from "@/assets/gl-gull.webp";
import gl_compass from "@/assets/gl-compass.webp";
import gl_toadtear from "@/assets/gl-toadtear.webp";
import gl_feather from "@/assets/gl-feather.webp";
import gr_viburnum from "@/assets/gr-viburnum.webp";
import gr_adiantum from "@/assets/gr-adiantum.webp";
import gr_asarum from "@/assets/gr-asarum.webp";
import gr_hellebore from "@/assets/gr-hellebore.webp";
import gr_cyclamen from "@/assets/gr-cyclamen.webp";
import ph_digitalis from "@/assets/ph-digitalis.webp";
import ph_angelica from "@/assets/ph-angelica.webp";
import ph_artemisia from "@/assets/ph-artemisia.webp";
import ph_salvia from "@/assets/ph-salvia.webp";
import ph_thyme from "@/assets/ph-thyme.webp";
import mo_sanguisorba from "@/assets/mo-sanguisorba.webp";
import mo_heather from "@/assets/mo-heather.webp";
import mo_deschampsia from "@/assets/mo-deschampsia.webp";
import mo_anemone from "@/assets/mo-anemone.webp";
import glasshouseBg from "@/assets/room-glasshouse.webp";
import grottoBg from "@/assets/room-grotto.webp";
import physickBg from "@/assets/room-physick.webp";
import moorBg from "@/assets/room-moor.webp";


import p_beans from "@/assets/p-beans.webp";
import p_chives from "@/assets/p-chives.webp";
import p_nasturtium from "@/assets/p-nasturtium.webp";
import p_borage from "@/assets/p-borage.webp";
import p_beet from "@/assets/p-beet.webp";
import p_lettuce from "@/assets/p-lettuce.webp";
import p_pumpkin from "@/assets/p-pumpkin.webp";
import p_basil from "@/assets/p-basil.webp";
import gl_pelargonium from "@/assets/gl-pelargonium.webp";
import gl_wateringcan from "@/assets/gl-wateringcan.webp";
import gl_hyacinth from "@/assets/gl-hyacinth.webp";
import gl_hoya from "@/assets/gl-hoya.webp";
import gl_mister from "@/assets/gl-mister.webp";
import gr_asplenium from "@/assets/gr-asplenium.webp";
import gr_polystichum from "@/assets/gr-polystichum.webp";
import gr_matteuccia from "@/assets/gr-matteuccia.webp";
import gr_marchantia from "@/assets/gr-marchantia.webp";
import gr_saxifraga from "@/assets/gr-saxifraga.webp";
import gr_tiarella from "@/assets/gr-tiarella.webp";
import gr_shell from "@/assets/gr-shell.webp";
import gr_button from "@/assets/gr-button.webp";
import gr_glass from "@/assets/gr-glass.webp";
import gr_boat from "@/assets/gr-boat.webp";
import gr_sagina from "@/assets/gr-sagina.webp";
import gr_leucobryum from "@/assets/gr-leucobryum.webp";
import gr_sphagnum from "@/assets/gr-sphagnum.webp";
import gr_letters from "@/assets/gr-letters.webp";
import ph_lavender from "@/assets/ph-lavender.webp";
import ph_melissa from "@/assets/ph-melissa.webp";
import ph_chamomile from "@/assets/ph-chamomile.webp";
import ph_yarrow from "@/assets/ph-yarrow.webp";
import ph_hypericum from "@/assets/ph-hypericum.webp";
import ph_echinacea from "@/assets/ph-echinacea.webp";
import ph_valerian from "@/assets/ph-valerian.webp";
import ph_nepeta from "@/assets/ph-nepeta.webp";
import ph_bottle from "@/assets/ph-bottle.webp";
import ph_scales from "@/assets/ph-scales.webp";
import ph_pouch from "@/assets/ph-pouch.webp";
import mo_eriophorum from "@/assets/mo-eriophorum.webp";
import mo_bilberry from "@/assets/mo-bilberry.webp";
import mo_cranberry from "@/assets/mo-cranberry.webp";
import mo_juniper from "@/assets/mo-juniper.webp";
import mo_molinia from "@/assets/mo-molinia.webp";
import mo_sedge from "@/assets/mo-sedge.webp";
import mo_crowberry from "@/assets/mo-crowberry.webp";
import mo_lichen from "@/assets/mo-lichen.webp";
import mo_hagstone from "@/assets/mo-hagstone.webp";
import mo_bell from "@/assets/mo-bell.webp";
import mo_cairn from "@/assets/mo-cairn.webp";
import front_a from "@/assets/potager-front-a.webp";
import front_b from "@/assets/potager-front-b.webp";
import front_c from "@/assets/potager-front-c.webp";
import front_d from "@/assets/potager-front-d.webp";
import front_e from "@/assets/potager-front-e.webp";

const FRONTS = { a: front_a, b: front_b, c: front_c, d: front_d, e: front_e };

const FROGS = [{ x: 52, y: 62 }, { x: 66, y: 66 }, { x: 54, y: 76 }];
const LIGHTS = [{ x: 10, y: 19, s: 9 }, { x: 91, y: 25, s: 8 }, { x: 89, y: 60, s: 10 }, { x: 22, y: 18, s: 14 }, { x: 25, y: 30, s: 10 }];
const SPARKS = Array.from({ length: 14 }, (_, i) => ({ x: (i * 37 + 11) % 96 + 2, y: (i * 53 + 17) % 80 + 10, d: (i % 5) * 0.9 }));

const POTAGER_LIGHTS = [{ x: 7, y: 18, s: 10 }, { x: 74, y: 22, s: 12 }, { x: 30, y: 52, s: 9 }, { x: 62, y: 70, s: 9 }];

// Warm glow spots over the string lights baked into the dusk glasshouse background.
const GARLAND = [
  { x: 6, y: 6, s: 5 }, { x: 17, y: 10, s: 4.5 }, { x: 27, y: 14, s: 5 }, { x: 37, y: 19, s: 4.5 },
  { x: 47, y: 24, s: 5 }, { x: 57, y: 21, s: 4.5 }, { x: 68, y: 20, s: 4 }, { x: 79, y: 17, s: 4.5 }, { x: 96, y: 14, s: 5 },
];

export const PICS: Record<GardenPlant["id"], string> = {
  "gr-sagina": gr_sagina, "gr-leucobryum": gr_leucobryum, "gr-sphagnum": gr_sphagnum,
  "p-romanesco": romanesco, "p-cabbage": veggie, chard, artichoke, kale, herbs, calendula, strawberry,
  "p-beans": p_beans, "p-chives": p_chives, "p-nasturtium": p_nasturtium, "p-borage": p_borage, "p-beet": p_beet, "p-lettuce": p_lettuce, "p-pumpkin": p_pumpkin, "p-basil": p_basil, "gl-pelargonium": gl_pelargonium, "gl-wateringcan": gl_wateringcan, "gl-hyacinth": gl_hyacinth, "gl-hoya": gl_hoya, "gl-mister": gl_mister, "gr-asplenium": gr_asplenium, "gr-polystichum": gr_polystichum, "gr-matteuccia": gr_matteuccia, "gr-marchantia": gr_marchantia, "gr-saxifraga": gr_saxifraga, "gr-tiarella": gr_tiarella, "gr-shell": gr_shell, "gr-button": gr_button, "gr-glass": gr_glass, "gr-boat": gr_boat, "gr-letters": gr_letters, "ph-lavender": ph_lavender, "ph-melissa": ph_melissa, "ph-chamomile": ph_chamomile, "ph-yarrow": ph_yarrow, "ph-hypericum": ph_hypericum, "ph-echinacea": ph_echinacea, "ph-valerian": ph_valerian, "ph-nepeta": ph_nepeta, "ph-bottle": ph_bottle, "ph-scales": ph_scales, "ph-pouch": ph_pouch, "mo-eriophorum": mo_eriophorum, "mo-bilberry": mo_bilberry, "mo-cranberry": mo_cranberry, "mo-juniper": mo_juniper, "mo-molinia": mo_molinia, "mo-sedge": mo_sedge, "mo-crowberry": mo_crowberry, "mo-lichen": mo_lichen, "mo-hagstone": mo_hagstone, "mo-bell": mo_bell, "mo-cairn": mo_cairn,
  lily, lily2, kiwi, romanesco, eryngium, veggie, chrysanthemum, peony,
  mushroom, fern, "copper-fern": copperFern, ajuga, veronica, moneywort, dogwood, hosta,
  "gl-lemon": gl_lemon, "gl-asparagus": gl_asparagus, "gl-asparagus2": gl_asparagus, "gl-succulents": gl_succulents, "gl-gull": gl_gull, "gl-compass": gl_compass, "gl-toadtear": gl_toadtear, "gl-feather": gl_feather, "gl-leucadendron": gl_leucadendron, "gl-chrysanthemum": gl_chrysanthemum, "gl-ficus": gl_ficus, "gr-viburnum": gr_viburnum, "gr-adiantum": gr_adiantum, "gr-asarum": gr_asarum, "gr-hellebore": gr_hellebore, "gr-cyclamen": gr_cyclamen, "ph-digitalis": ph_digitalis, "ph-angelica": ph_angelica, "ph-artemisia": ph_artemisia, "ph-salvia": ph_salvia, "ph-thyme": ph_thyme, "mo-sanguisorba": mo_sanguisorba, "mo-heather": mo_heather, "mo-deschampsia": mo_deschampsia, "mo-anemone": mo_anemone, "mo-eryngium": eryngium,
};

const NEW_ROOMS: Partial<Record<Room, { bg: string; alt: string }>> = {
  glasshouse: { bg: glasshouseBg, alt: "Уютная оранжерея в сумерках: деревянные стеллажи с глиняными горшками, верстак, подвесная корзина и тёплая гирлянда лампочек" },
  grotto: { bg: grottoBg, alt: "Мшистый грот: замшелые каменные ступени, родник из скалы, светящийся мох и тёмная заводь" },
  physick: { bg: physickBg, alt: "Аптекарский дворик: плитняк, навес с пучками сушёных трав, медный перегонный куб, котелок над огнём и каменные грядки" },
  moor: { bg: moorBg, alt: "Сумеречная пустошь: деревянные мостки, вереск, туман над холмами, стоячие камни и первая звезда" },
};

export function GardenScene({ room, count, fresh, night, hop, unlocked, onPass, onBack }: {
  room: Room; count: number; fresh: string | null; night: boolean; hop: number; unlocked: boolean; onPass: () => void; onBack?: (() => void) | undefined;
}) {
  const total = count;
  const pond = room === "pond";
  const [selected, setSelected] = useState<GardenPlant | null>(null);
  const [jumping, setJumping] = useState<number | null>(null);
  const jump = (i: number) => { setJumping(null); requestAnimationFrame(() => setJumping(i)); sfx.quack(); };
  const plantings = roomPlantings(room, total);
  const extra = NEW_ROOMS[room];
  const next = ROOM_ORDER[ROOM_ORDER.indexOf(room) + 1];
  const prev = ROOM_ORDER[ROOM_ORDER.indexOf(room) - 1];
  return (
    <>
      <div className={`garden-scene garden-room-${room} ${night ? "garden-night" : ""}`} role="group" aria-label={ROOM_NAMES[room]}>
        {extra ? <img src={extra.bg} alt={extra.alt} width={1536} height={1024} fetchPriority="high" className="pixel h-full w-full object-cover" /> : pond
          ? <img src={landscape} alt="Лесной теневой сад: ива на берегу склоняется над прудом с кувшинками, арка с огоньками, скамья и тропинка" width={1536} height={1024} fetchPriority="high" className="pixel h-full w-full object-cover" />
          : <img src={potagerBg} alt="Огород потаже: приподнятые грядки с плетёными бортиками, ивовые обелиски, терракотовые горшки и калитка в лес" width={1536} height={1024} fetchPriority="high" className="pixel h-full w-full object-cover" />}
        {next && (pond || room === "potager" || room === "glasshouse") && <Button variant="ghost" onClick={onPass} className={`garden-passage garden-passage-${room} ${unlocked ? "garden-passage-open" : ""}`}
          aria-label={`Пройти: ${ROOM_NAMES[next]}${unlocked ? "" : " — тропинка пока заросла"}`}
          title={unlocked ? ROOM_NAMES[next] : "Тропинка пока заросла"} />}
        {prev && onBack && <Button variant="ghost" size="icon" onClick={onBack} className={`garden-back ${room === "potager" ? "garden-back-gate" : ""}`} aria-label={`Вернуться: ${ROOM_NAMES[prev]}`} title={`Вернуться: ${ROOM_NAMES[prev]}`}><DoorOpen /></Button>}
        {plantings.flatMap((planting) => gardenDriftInstances(room, planting, planting.earned).map((plant) => (
          <Button key={`${plant.id}-${plant.driftIndex}`} variant="ghost" aria-label={plant.driftIndex ? `${plant.name} · куртина ${plant.driftIndex + 1}` : plant.name} title={plant.name}
            onClick={() => setSelected(plant)}
            className={`garden-plant garden-layer-${plant.layer} ${fresh === plant.id ? "garden-plant-fresh" : ""} ${plant.id === "mushroom" ? "garden-mushroom" : ""} ${plant.id === "gl-lemon" ? "garden-lemon" : ""}`}
            style={{ "--plant-x": `${plant.x}%`, "--plant-y": `${plant.y}%`, "--plant-width": `${plant.size}%`, "--plant-depth": plant.depth ?? Math.round(plant.y) } as CSSProperties}>
            {Array.from({ length: visibleGardenCopies(room, plant, planting.copies) }, (_, i) => (
              <img key={i} src={PICS[plant.id]} alt="" width={400} height={400} 
                className={`pixel garden-sprite garden-sprite-${i}`} />
            ))}
          </Button>
        )))}
        {room === "potager" && (Object.keys(POTAGER_BEDS) as (keyof typeof POTAGER_BEDS)[]).map((id) => {
          const bed = POTAGER_BEDS[id];
          return <img key={id} src={FRONTS[id]} alt="" aria-hidden className="pixel garden-front"
            style={{ left: `${bed.x}%`, top: `${bed.y}%`, width: `${bed.width}%`, height: `${bed.height}%`, zIndex: bed.depth }} />;
        })}
        {night && (pond || room === "potager") && (pond ? LIGHTS : POTAGER_LIGHTS).map((l, i) => <span key={`l${i}`} aria-hidden className="garden-light" style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.s}%`, animationDelay: `${i * 0.7}s` } as CSSProperties} />)}
        {room === "glasshouse" && GARLAND.map((g, i) => <span key={`g${i}`} aria-hidden className="garden-garland" style={{ left: `${g.x}%`, top: `${g.y}%`, width: `${g.s}%`, animationDelay: `${(i % 4) * 0.9}s` } as CSSProperties} />)}
        <div className="garden-fog garden-fog-1" aria-hidden />
        <div className="garden-fog garden-fog-2" aria-hidden />
        {SPARKS.map((p, i) => <span key={i} aria-hidden className="garden-spark" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.d}s` } as CSSProperties} />)}
        {pond && FROGS.map((f, i) => (
          <button key={`${i}-${hop}`} type="button" aria-label="Лягушка — квакнуть" onClick={() => jump(i)} onAnimationEnd={() => setJumping(null)}
            className={`garden-frog ${jumping === i || (hop > 0 && i === hop % FROGS.length) ? "garden-frog-jump" : ""}`}
            style={{ left: `${f.x}%`, top: `${f.y}%` } as CSSProperties}>
            <img src={frog} alt="" width={146} height={160} className="pixel h-full w-full object-contain" style={{ transform: i % 2 ? "scaleX(-1)" : undefined }} />
          </button>
        ))}
      </div>
      <div className="min-h-16 border-b border-border/60 py-3" aria-live="polite">
        {selected ? <>
          <p className="text-sm font-semibold text-primary">{selected.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{selected.botanical} · {LAYERS[selected.layer]} · {HABITATS[selected.habitat]}</p>
        </> : <p className="text-sm text-muted-foreground">{total === 0 ? ROOM_EMPTY[room] : "Всё, что здесь выросло, остаётся с тобой."}</p>}
      </div>
    </>
  );
}