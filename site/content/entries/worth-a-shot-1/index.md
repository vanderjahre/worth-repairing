---
title: "Worth a Shot: Part 1"
date: 2026-12-22
division: rmd
---
<figure class="i-lamp i-saw" aria-label="A drawing of the 1858 CO2 pistol from the side, a Remington-style revolver with a long octagonal barrel, hanging on a finger through its trigger guard. Move the mouse over it and it spins around the finger, like a gunfighter's, and settles level again.">
<canvas></canvas>
<figcaption>the 1858</figcaption>
<script src="pistol.js"></script>
</figure>

Every Western has the scene where the gun won't fire, betraying its owner when it matters most. That scene played out for me when I was showing off a brand-new airgun with a fistful of CO2 cartridges.

## As Received
A few months ago, I bought an airgun from [Barra Airguns](https://www.barraairguns.com/products/1858-co2-pistol-kit). It was a novelty purchase intended for a Western-themed event where it would pull double duty: a costume piece and a toy for plinking cans[^christmas]. I loaded a CO2 cartridge, shot a few BBs, and packed it away until the event, a few weeks later.

When the event rolled around, I pulled the airgun out and found that the CO2 cartridge was empty. That made sense. Holding a seal for several weeks would be pretty impressive for a toy like this. I had a few spare cartridges with me, so I loaded one. Poof! All of the pressurized CO2 shot out. **All 800 psi, all at once.**

It was only my second time using the airgun, so I thought I'd done something wrong. I loaded another cartridge and... poof. Same result. It didn't seem to be a user error, it seemed like the airgun's fault. Unfortunately, the airgun ended up being an idle costume piece.

## Findings
When I got home, I wanted to fix it. I inspected the seal geometry and figured there must be an o-ring missing. If the airgun couldn't make a good seal on the surface of the cartridge, that would explain why all of the gas immediately rushed out when it was punctured. I reached out to the company to find the missing o-ring size so I could buy a replacement.

![The airgun with its cover removed, showing the seal location](open-gun.jpg "The airgun with its cover removed."){size=50%}

Unfortunately, they don't seem to sell the part. They also didn't tell me the size. But (to my pleasant surprise), they quickly shipped a replacement airgun. An entirely new one, straight from the factory!

So now I have two Barra air pistols: a working one and a broken one. When it comes to repairing an object without access to all of the critical maintenance documentation, this is basically the best-case scenario. I compared the two. It turns out, there's no o-ring in the new airgun either. Instead, there's just a small green face seal that makes contact with the CO2 cartridge. But I did notice one thing...

The puncture pin extends far beyond the seal on the broken gun than on the new one. My leading theory is that the face seal underwent something called **compression set**. This is a [common property of polymer materials](https://www.xometry.com/resources/3d-printing/compression-set/). When they're put in compression for a long time, the polymer relaxes. When the compressive load is removed, the polymer doesn't return to its initial size. It stays small. When I left the CO2 cartridge in the airgun, **I was probably ruining the seal without knowing it.**

<figure class="i-row i-set" aria-label="Three drawings of a rubber seal in section, side by side. First, the seal as made, its height marked. Second, the seal squeezed under a steel plate, shorter and bulging out at the sides. Third, the seal after the plate is removed: it has sprung back, but not to its first height; its original outline is dashed behind it, and the height it lost is marked in red. Move the mouse over it and the plate in the middle drawing lifts off.">
<div class="i-row-cells">
<div><canvas></canvas><span>As made</span></div>
<div><canvas></canvas><span>Under load</span></div>
<div><canvas></canvas><span>After release</span></div>
</div>
<figcaption>compression set</figcaption>
<script src="compression.js"></script>
</figure>

## Work Performed
There's no way to reverse compression set. If this is the issue, the factory seal is toast. But, just to be sure, I checked one other thing. A common failure for airguns is that a valve further down the line sticks open. I applied a few small drops of silicone oil down the puncture pin. Then I worked the trigger and hammer mechanisms to spread the oil through the internals.

I loaded another CO2 cartridge into the broken gun and... Poof. A quick burst of CO2 fog spread from the handle. The gas definitely escaped from the cartridge-to-airgun interface. That's good... the face seal is readily accessible for service!

What are the next steps? I bought a couple of packs of [standard size](/entries/standard-interfaces/) o-rings (5.5 mm OD x 2.5 mm ID & 6.5 mm OD x 2.5 mm ID). My intention is to add an o-ring on top of the existing face seal to make up the height the factory seal lost. If this works, I'll need to be careful that the o-ring sits properly against the CO2 cartridge every time. And that I don't lose the o-ring when I'm changing cartridges!

There are a few challenges to this completely optional repair. Working with pressurized gas requires precautions: wear safety goggles and don't point the airgun in a direction that could cause damage. Also, the testing will be expensive. These CO2 cartridges are pass-fail... they either hold pressure or they don't. And each cartridge is about $1. If I don't want to blow a lot of money testing silly changes, I'll need to [stew on](/entries/letting-a-design-stew/) a proper repair sequence.

Stay tuned for Part 2: we'll see if we end up with one airgun or two![^zero]

[^christmas]: Tis the season, [You'll shoot your eye out, kid!](https://www.youtube.com/watch?v=kPDY1uM4WKQ)
[^zero]: Or if something goes catastrophically wrong and I end up with zero somehow!