global.rpg = {
emoticon(string) {
string = string.toLowerCase()
let emot = {
role: '🏅',
level: '⬆️' 
}
let results = Object.keys(emot).map(v => [v, new RegExp(v, 'gi')]).filter(v => v[1].test(string))
if (!results.length) return ''
else return emot[results[0][0]]
},
role(level) {
level = parseInt(level)
if (isNaN(level)) return { name: '', level: '' }
const role = [
{ name: 'مـبـتـدئ V', level: 0 }, { name: 'مـبـتـدئ IV', level: 4 }, { name: 'مـبـتـدئ III', level: 8 }, { name: 'مـبـتـدئ II', level: 12 }, { name: 'مـبـتـدئ I', level: 16 },
{ name: 'مـتـدرب V', level: 20 }, { name: 'مـتـدرب IV', level: 24 }, { name: 'مـتـدرب III', level: 28 }, { name: 'مـتـدرب II', level: 32 }, { name: 'مـتـدرب I', level: 36 },
{ name: 'مـسـتـكـشـف V', level: 40 }, { name: 'مـسـتـكـشـف IV', level: 44 }, { name: 'مـسـتـكـشـف III', level: 48 }, { name: 'مـسـتـكـشـف II', level: 52 }, { name: 'مـسـتـكـشـف I', level: 56 },
{ name: 'مـعـلـم V', level: 60 }, { name: 'مـعـلـم IV', level: 64 }, { name: 'مـعـلـم III', level: 68 }, { name: 'مـعـلـم II', level: 72 }, { name: 'مـعـلـم I', level: 76 },
{ name: 'IRON V', level: 80 }, { name: 'IRON IV', level: 84 }, { name: 'IRON III', level: 88 }, { name: 'IRON II', level: 92 }, { name: 'IRON I', level: 96 },
{ name: 'فـضـي V', level: 100 }, { name: 'فـضـي IV', level: 104 }, { name: 'فـضـي III', level: 108 }, { name: 'فـضـي II', level: 112 }, { name: 'فـضـي I', level: 116 },
{ name: 'فـضـي V', level: 120 }, { name: 'فـضـي IV', level: 124 }, { name: 'فـضـي III', level: 128 }, { name: 'فـضـي II', level: 132 }, { name: 'فـضـي I', level: 136 },
{ name: 'ذهـبـي V', level: 140 }, { name: 'ذهـبـي IV', level: 144 }, { name: 'ذهـبـي III', level: 148 }, { name: 'ذهـبـي II', level: 152 }, { name: 'ذهـبـي I', level: 156 },
{ name: 'بلاتــينيوم V', level: 180 }, { name: 'بلاتــينيوم IV', level: 184 }, { name: 'بلاتــينيوم III', level: 188 }, { name: 'بلاتــينيوم II', level: 192 }, { name: 'بلاتــينيوم I', level: 196 },
{ name: 'NECROMANCER V', level: 200 }, { name: 'NECROMANCER IV', level: 204 }, { name: 'NECROMANCER III', level: 208 }, { name: 'NECROMANCER II', level: 212 }, { name: 'NECROMANCER I', level: 216 },
{ name: 'WARLOCK V', level: 220 }, { name: 'WARLOCK IV', level: 224 }, { name: 'WARLOCK III', level: 228 }, { name: 'WARLOCK II', level: 232 }, { name: 'WARLOCK I', level: 236 },
{ name: 'WIZARD V', level: 240 }, { name: 'WIZARD IV', level: 244 }, { name: 'WIZARD III', level: 248 }, { name: 'WIZARD II', level: 252 }, { name: 'WIZARD I', level: 256 },
{ name: 'SAGE V', level: 260 }, { name: 'SAGE IV', level: 264 }, { name: 'SAGE III', level: 268 }, { name: 'SAGE II', level: 272 }, { name: 'SAGE I', level: 276 },
{ name: 'PRIEST V', level: 280 }, { name: 'PRIEST IV', level: 284 }, { name: 'PRIEST III', level: 288 }, { name: 'PRIEST II', level: 292 }, { name: 'PRIEST I', level: 296 },
{ name: 'ROGUE V', level: 300 }, { name: 'ROGUE IV', level: 304 }, { name: 'ROGUE III', level: 308 }, { name: 'ROGUE II', level: 312 }, { name: 'ROGUE I', level: 316 },
{ name: 'BRAWLER V', level: 320 }, { name: 'BRAWLER IV', level: 324 }, { name: 'BRAWLER III', level: 328 }, { name: 'BRAWLER II', level: 332 }, { name: 'BRAWLER I', level: 336 },
{ name: 'ARCHER V', level: 340 }, { name: 'ARCHER IV', level: 344 }, { name: 'ARCHER III', level: 348 }, { name: 'ARCHER II', level: 352 }, { name: 'ARCHER I', level: 356 },
{ name: 'SNIPER V', level: 360 }, { name: 'SNIPER IV', level: 364 }, { name: 'SNIPER III', level: 368 }, { name: 'SNIPER II', level: 372 }, { name: 'SNIPER I', level: 376 },
{ name: 'NINJA V', level: 380 }, { name: 'NINJA IV', level: 384 }, { name: 'NINJA III', level: 388 }, { name: 'NINJA II', level: 392 }, { name: 'NINJA I', level: 396 },
{ name: 'SAMURAI V', level: 400 }, { name: 'SAMURAI IV', level: 404 }, { name: 'SAMURAI III', level: 408 }, { name: 'SAMURAI II', level: 412 }, { name: 'SAMURAI I', level: 416 },
{ name: 'BERSERKER V', level: 420 }, { name: 'BERSERKER IV', level: 424 }, { name: 'BERSERKER III', level: 428 }, { name: 'BERSERKER II', level: 432 }, { name: 'BERSERKER I', level: 436 },
{ name: 'LEGEND V', level: 440 }, { name: 'LEGEND IV', level: 444 }, { name: 'LEGEND III', level: 448 }, { name: 'LEGEND II', level: 452 }, { name: 'LEGEND I', level: 456 },
{ name: 'CHAMPION V', level: 460 }, { name: 'CHAMPION IV', level: 464 }, { name: 'CHAMPION III', level: 468 }, { name: 'CHAMPION II', level: 472 }, { name: 'CHAMPION I', level: 476 },
{ name: 'GRANDMASTER V', level: 480 }, { name: 'GRANDMASTER IV', level: 484 }, { name: 'GRANDMASTER III', level: 488 }, { name: 'GRANDMASTER II', level: 492 }, { name: 'GRANDMASTER I', level: 496 },
{ name: 'Elder V', level: 500 }, { name: 'Elder IV', level: 504 }, { name: 'Elder III', level: 508 }, { name: 'Elder II', level: 512 }, { name: 'Elder I', level: 516 },
{ name: 'Immortal V', level: 520 }, { name: 'Immortal IV', level: 524 }, { name: 'Immortal III', level: 528 }, { name: 'Immortal II', level: 532 }, { name: 'Immortal I', level: 536 },
{ name: 'Nephalem V', level: 540 }, { name: 'Nephalem IV', level: 544 }, { name: 'Nephalem III', level: 548 }, { name: 'Nephalem II', level: 552 }, { name: 'Nephalem I', level: 556 },
{ name: 'Eternal V', level: 560 }, { name: 'Eternal IV', level: 564 }, { name: 'Eternal III', level: 568 }, { name: 'Eternal II', level: 572 }, { name: 'Eternal I', level: 576 },
{ name: 'Neptune V', level: 580 }, { name: 'Neptune IV', level: 584 }, { name: 'Neptune III', level: 588 }, { name: 'Neptune II', level: 592 }, { name: 'Neptune I', level: 596 },
{ name: 'Pluto V', level: 600 }, { name: 'Pluto IV', level: 604 }, { name: 'Pluto III', level: 608 }, { name: 'Pluto II', level: 612 }, { name: 'Pluto I', level: 616 },
{ name: 'Eris V', level: 620 }, { name: 'Eris IV', level: 624 }, { name: 'Eris III', level: 628 }, { name: 'Eris II', level: 632 }, { name: 'Eris I', level: 636 },
{ name: 'Ascension V', level: 640 }, { name: 'Ascension IV', level: 644 }, { name: 'Ascension III', level: 648 }, { name: 'Ascension II', level: 652 }, { name: 'Ascension I', level: 656 },
{ name: 'Elysium V', level: 660 }, { name: 'Elysium IV', level: 664 }, { name: 'Elysium III', level: 668 }, { name: 'Elysium II', level: 672 }, { name: 'Elysium I', level: 676 },
{ name: 'Ether V', level: 680 }, { name: 'Ether IV', level: 684 }, { name: 'Ether III', level: 688 }, { name: 'Ether II', level: 692 }, { name: 'Ether I', level: 696 },
{ name: 'Gaea V', level: 700 }, { name: 'Gaea IV', level: 704 }, { name: 'Gaea III', level: 708 }, { name: 'Gaea II', level: 712 }, { name: 'Gaea I', level: 716 },
{ name: 'Hades V', level: 720 }, { name: 'Hades IV', level: 724 }, { name: 'Hades III', level: 728 }, { name: 'Hades II', level: 732 }, { name: 'Hades I', level: 736 },
{ name: 'مـاسـي V', level: 740 }, { name: 'مـاسـي IV', level: 744 }, { name: 'مـاسـي III', level: 748 }, { name: 'مـاسـي II', level: 752 }, { name: 'مـاسـي I', level: 756 },
{ name: 'مـاسـي V', level: 760 }, { name: 'مـاسـي IV', level: 764 }, { name: 'مـاسـي III', level: 768 }, { name: 'مـاسـي II', level: 772 }, { name: 'مـاسـي I', level: 776 },
{ name: 'مـحـتـرف فـي CURIOSITYBOT-MD V', level: 780 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD IV', level: 784 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD III', level: 788 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD II', level: 792 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD I', level: 796 },
{ name: 'مـحـتـرف فـي CURIOSITYBOT-MD V', level: 800 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD IV', level: 804 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD III', level: 808 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD II', level: 812 }, { name: 'مـحـتـرف فـي CURIOSITYBOT-MD I', level: 816 },
{ name: 'سـوبـر بـرو V', level: 820 }, { name: 'سـوبـر بـرو IV', level: 824 }, { name: 'سـوبـر بـرو III', level: 828 }, { name: 'سـوبـر بـرو II', level: 832 }, { name: 'سـوبـر بـرو I', level: 836 },
{ name: 'سـوبـر بـرو V', level: 840 }, { name: 'سـوبـر بـرو IV', level: 844 }, { name: 'سـوبـر بـرو III', level: 848 }, { name: 'سـوبـر بـرو II', level: 852 }, { name: 'سـوبـر بـرو I', level: 856 },
{ name: 'أسـطـوري V', level: 860 }, { name: 'أسـطـوري IV', level: 864 }, { name: 'أسـطـوري III', level: 868 }, { name: 'أسـطـوري II', level: 872 }, { name: 'أسـطـوري I', level: 876 },
{ name: 'Nova V', level: 880 }, { name: 'Nova IV', level: 884 }, { name: 'Nova III', level: 888 }, { name: 'Nova II', level: 892 }, { name: 'Nova I', level: 896 },
{ name: 'أسـطـوري V', level: 900 }, { name: 'أسـطـوري IV', level: 904 }, { name: 'أسـطـوري III', level: 908 }, { name: 'أسـطـوري II', level: 912 }, { name: 'أسـطـوري I', level: 916 },
{ name: 'أسـطـوره V', level: 920 }, { name: 'أسـطـوره IV', level: 924 }, { name: 'أسـطـوره III', level: 928 }, { name: 'أسـطـوره II', level: 932 }, { name: 'أسـطـوره I', level: 936 },
{ name: 'أسـطـوره V', level: 940 }, { name: 'أسـطـوره IV', level: 944 }, { name: 'أسـطـوره III', level: 948 }, { name: 'أسـطـوره II', level: 952 }, { name: 'أسـطـوره I', level: 956 },
{ name: 'نـجـمـي V', level: 960 }, { name: 'نـجـمـي IV', level: 964 }, { name: 'نـجـمـي III', level: 968 }, { name: 'نـجـمـي II', level: 972 }, { name: 'نـجـمـي I', level: 976 },
{ name: 'الـقـمـة الـفـلـكـيـه V', level: 980 }, { name: 'الـقـمـة الـفـلـكـيـه IV', level: 984 }, { name: 'الـقـمـة الـفـلـكـيـه III', level: 988 }, { name: 'الـقـمـة الـفـلـكـيـه II', level: 992 }, { name: 'الـقـمـة الـفـلـكـيـه I', level: 996 },
{ name: 'الـنـخـبـة الـعـالـمـيـه V', level: 1000 }, { name: 'الـنـخـبـة الـعـالـمـيـه IV', level: 1004 }, { name: 'الـنـخـبـة الـعـالـمـيـه III', level: 1008 }, { name: 'الـنـخـبـة الـعـالـمـيـه II', level: 1012 }, { name: 'الـنـخـبـة الـعـالـمـيـه I', level: 1016 },
{ name: 'الـنـخـبـة الـعـالـمـيـه V', level: 1020 }, { name: 'الـنـخـبـة الـعـالـمـيـه IV', level: 1024 }, { name: 'الـنـخـبـة الـعـالـمـيـه III', level: 1028 }, { name: 'الـنـخـبـة الـعـالـمـيـه II', level: 1032 }, { name: 'الـنـخـبـة الـعـالـمـيـه I', level: 1036 },
{ name: 'الـنـخـبـة الـعـالـمـيـه V', level: 1040 }, { name: 'الـنـخـبـة الـعـالـمـيـه IV', level: 1044 }, { name: 'الـنـخـبـة الـعـالـمـيـه III', level: 1048 }, { name: 'الـنـخـبـة الـعـالـمـيـه II', level: 1052 }, { name: 'الـنـخـبـة الـعـالـمـيـه I', level: 1056 },
{ name: 'الـنـخـبـة الـعـالـمـيـه V', level: 1060 }, { name: 'الـنـخـبـة الـعـالـمـيـه IV', level: 1064 }, { name: 'الـنـخـبـة الـعـالـمـيـه III', level: 1068 }, { name: 'الـنـخـبـة الـعـالـمـيـه II', level: 1072 }, { name: 'الـنـخـبـة الـعـالـمـيـه I', level: 1076 },
]

return role.reverse().find(role => level >= role.level)
}}

