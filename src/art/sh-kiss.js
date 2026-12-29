/* A crescent of two sharks, with a little kiss between the two snouts.
   The eyelashes follow the tilt of each face; do not replace them with round eyes. */
{
  const parts = [], pen='#293767', berry='#993767', lash='#331c41', cream='#fff9ed';
  const pts = v => v.split(' ').map(a=>a.split(',').map(Number));
  const shape = v => S(...pts(v)), stroke = v => L(...pts(v));
  const add = (d,f,f2,o) => parts.push({d:typeof d==='string'?shape(d):d,f,f2,ln:pen,w:9,paintWidth:9,...o});
  const line = (v,ln,w,o) => parts.push({d:typeof v==='string'?stroke(v):v,ln,w,tap:1,...o});
  const glint = (v,f,on) => add(v,f,null,{no:1,on});
  const soft = (name,x,y,r,tilt) => {
    for (let i=0;i<13;i++) glint(E(x,y,r*(1-i*.058),r*(.5-i*.026),tilt),'#ff4f731f',name);
    glint([E(x-20,y-6,5,4),E(x-6,y-10,3,3),E(x+15,y-7,3,2)],'#fff5dfcc',name);
  };
  const hi=(v,name,col='#bcf6ff')=>line(v,col,8,{on:name,ornament:1});
  const gills=(x,y,dx,dy,flip,s,name)=>{
    for (let j=0;j<3;j++) {
      const p=[[0,0],[-11,19],[-13,42],[-8,60]].map(([u,v])=>[x+j*dx+u*flip*s,y+j*dy+v*s]);
      line(L(...p),'#303f71',10*s,{on:name});
      hi(L(...p.map(([px,py])=>[px-4*flip,py+3])),name,'#c6e0f380');
    }
  };

  // The curled tail and backs of the mother.
  add('211,563 190,524 153,482 107,454 60,449 45,462 62,488 85,537 127,595 144,629 122,669 77,707 61,727 84,737 149,732 197,708 233,673 261,624',
      '#89c5ef','#445893',{s:2,n:'tail'});
  hi('57,462 106,476 155,512','tail');
  hi('76,727 123,719 171,695','tail');
  add('156,389 150,323 136,261 100,211 80,179 106,164 179,168 236,191 296,244 296,313',
      '#85c7fb','#536da9',{n:'dorsal',s:2});
  hi('97,182 155,179 216,204','dorsal');
  add('147,430 154,359 181,302 238,240 307,206 397,200 463,218 532,261 583,321 614,386 611,424 591,447 568,458 562,468 558,483 535,500 509,512 464,546 433,603 445,665 478,701 495,751 450,775 352,762 311,755 238,714 184,632 155,535',
      '#85afed','#3b477b',{s:1,n:'mom'});
  glint('137,380 182,471 222,567 306,670 431,734 520,785 372,840 174,695 131,521','#5d478342','mom');
  add('226,424 301,405 373,393 423,395 486,408 552,421 636,413 653,509 548,601 540,782 495,826 431,782 355,714 299,623 256,520',
      cream,'#f8c9c5',{on:'mom',ln:'#69669b',w:4,paintWidth:6});
  hi('371,215 440,226 494,252 537,290','mom','#efffff');
  hi('452,249 492,272 518,294','mom','#dff8ff9e');
  glint([E(554,349,8,5,23),E(567,359,4,3),E(546,359,4,3)],'#e2f8ffbf','mom');
  soft('mom',410,434,67,15);
  gills(225,359,23,4,1,.62,'mom');
  // An ivory pearl necklace with a small heart-shaped pendant.
  line('148,410 203,465 250,500 320,524 358,531','#a66c55',9,{tap:2,paintWidth:6});
  for(let i=0;i<=8;i++) {
    const t=i/8, x=159+174*t+50*t*t, y=421+220*t-113*t*t, r=15+2*t;

    add(E(x,y,r),'#fffce7','#ffcd9a',{keep:1,ln:'#935564',w:3,ornament:1});
    glint(E(x-r*.27,y-r*.31,5,5),'#ffffff');
  }
  add('337,540 319,532 297,541 295,568 330,615 340,619 380,574 384,548 366,534',
      '#ffcc56','#fc8053',{keep:1,ln:'#b85151',w:6});
  glint(E(312,550,8,5,-33),'#ffe9ac');
  // A hibiscus in five curled petals over one temple.
  const petals=[], petalMarks=[];
  for(let i=0;i<5;i++){
    const turn = d=>TF(d,0,0,1.13,72*i-16,282,265);
    petals.push(turn(shape('267,266 243,222 244,190 269,164 298,168 321,198 317,224 294,262')));
    petalMarks.push(turn(stroke('280,254 272,226 276,198')),turn(stroke('283,254 294,234 301,218')));
  }
  petals.forEach(d=>add(d,'#ffabd1','#ed5896',{keep:1,w:6,paintWidth:6,ln:berry}));
  line(stroke('176,282 181,250 211,242 234,246'),'#ffe6e4',8,{ornament:1});
  line(stroke('230,188 245,169 266,166 286,174'),'#ffe6e4',8,{ornament:1});
  line(petalMarks,'#fff8dc',6,{ornament:1});
  add(E(282,265,39),'#fffaba','#ffb941',{keep:1,w:5,ln:'#ac4c52'});
  glint([E(272,255,9),E(291,253,4)],'#ffffee');
  // Lashes, dimple and smile.
  line('429,323 472,358 510,373 549,365',lash,19,{on:'mom'});
  line(['454,349 439,346 416,325','470,360 445,359 426,346','480,366 460,369 443,367'].map(stroke),lash,8,{tap:2,on:'mom'});
  line('459,284 488,280 522,294','#34406c',10,{on:'mom'});
  add(E(581,398,9,6,29),pen,null,{on:'mom',solid:1,w:2});
  line('460,455 478,474 511,480 540,469 551,474',lash,9,{on:'mom'});
  line('448,462 459,454 473,454','#984a62',6,{on:'mom'});

  // The little one nestles into her flipper.
  add('727,742 790,682 851,644 901,622 945,614 952,632 924,684 889,722 854,747 882,779 904,831 894,847 844,831 801,804 766,806 715,793',
      '#87cbfb','#576cb1',{s:5,n:'smallTail'});
  hi('858,655 903,633 940,624','smallTail');
  glint('862,688 849,676 835,681 834,699 866,721 890,691 884,675 873,675','#ffc1d9','smallTail');
  add('415,651 409,613 428,568 473,527 531,487 556,476 593,463 639,444 696,441 758,473 815,563 830,634 819,713 772,795 678,851 535,868 438,852 376,826 310,749 326,696 395,710 461,710 443,687',
      '#8fccf9','#5565aa',{s:3,n:'baby'});
  add('393,612 477,617 558,609 636,584 695,588 718,629 725,720 716,812 746,867 528,909 305,830',
      '#fffced','#fbd1c6',{on:'baby',ln:'#69669b',w:4,paintWidth:6});
  hi('435,576 475,541 524,511 557,486','baby','#efffff');
  soft('baby',609,625,67,-19);
  gills(702,542,19,5,-1,.72,'baby');
  line('498,584 533,582 567,564 593,537',lash,16,{on:'baby'});
  line('523,534 544,518 567,512','#494781',7,{on:'baby'});
  add(E(450,600,7,5,-20),pen,null,{on:'baby',solid:1,w:2});
  add('442,631 475,644 523,644 561,631 575,620 566,651 538,676 505,682 473,671',
      '#472039','#812951',{n:'smile',keep:1,solid:1,ln:lash,w:5});
  glint('484,684 500,672 520,667 535,670 544,680 515,698','#fd89a9','smile');
  glint('461,636 468,648 475,653 483,650 488,637','#fffef5','smile');
  glint('534,639 542,647 548,647 554,641 555,631','#fffef5','smile');
  line('435,627 473,644 517,645 555,634 575,620',lash,7,{on:'baby'});
  line('559,621 574,621 581,631','#934760',7,{on:'baby'});
  // Folded nightcap in raspberry velour, with gathered pink band.
  add('645,437 670,369 715,323 793,312 856,349 889,401 915,498 920,545 893,550 849,487 828,476 813,506 803,521 761,469',
      '#ff99c1','#dc3d85',{s:4,n:'cap',ln:berry,keep:1});
  line('828,460 824,425 801,384','#bb3873',10,{on:'cap'});
  line('697,362 741,329 785,325','#fff5e0',11,{on:'cap',ornament:1});
  for(const [x,y,r] of [[726,364,24],[795,350,18],[857,392,21],[885,469,14],[779,408,19]]) {
    const sp=[[0,-1.2],[.28,-.3],[1,0],[.28,.3],[0,1.18],[-.28,.3],[-1,0],[-.28,-.3]].map(([dx,dy])=>[x+r*dx,y+r*dy]);
    glint(S(...sp),'#fff2e7','cap');
  }
  add('627,434 643,408 674,393 710,398 758,421 801,459 832,518 844,588 827,629 799,628 775,600 766,542 737,492 689,463 645,455',
      '#ffefef','#ffabc9',{keep:1,n:'band',w:7,ln:berry});
  hi('645,422 675,407 708,410 756,432','band','#ffffff');
  const stitches=stroke('645,435 678,435 739,461 780,526 798,581 815,607').p;
  for(let i=0;i<stitches.length-2;i+=3) line(L(stitches[i],stitches[i+1]),'#d67197',5,{on:'band',ornament:1});
  hi('799,475 824,527 831,593','band','#fff8e8');
  add('870,517 891,504 914,509 935,518 944,537 942,565 925,587 900,594 876,586 859,569 855,542',
     '#fff5e9','#ffb1cc',{keep:1,w:6,ln:berry});
  glint(E(880,531,12,6,-29),'#ffffff');
  add('683,689 716,663 756,680 763,716 736,764 683,788 636,786 620,771 647,736',
      '#83bdef','#485991',{n:'smallFin',w:7});
  hi('653,746 680,711 708,688','smallFin');
  // Mother's front flipper, a gentle scoop under the baby's chin.
  add('218,621 247,576 300,578 356,622 413,677 495,709 566,737 607,778 584,806 498,821 397,801 303,752 245,694',
      '#84baec','#455892',{n:'hug',s:6});
  hi('256,591 289,592 337,625 382,669','hug','#f2fcff');
  glint('219,642 310,726 415,779 500,798 571,787 615,764 621,813 477,846 255,794','#54539278','hug');
  hi('410,699 459,723 529,742','hug','#bae6ff');
  // A kiss, a heart.
  add('661,176 617,155 584,182 594,225 632,261 685,282 720,229 724,177 700,151',
      '#ffb6c9','#fa427b',{keep:1,s:7,ln:berry,w:7,n:'heart'});
  glint(E(608,181,16,8,-46),'#fff5e9','heart');
  ART('sh_kiss',{name:'Мамин поцілунок',play:'shark',eyes:[],parts});
}
