// Physical door and parcel center are different on the wider storefronts.
// Keep the coordinates here so walking, picking, the map and the renderer agree.
function front(door,height,finish,wall,trim,light,ink){
  return {door,height,finish,wall,trim,light,ink}
}
export const fronts={
  gig0:front(0,4.1,'brick','#753337','#57182b','#ffbc7e','#ffd19d'),
  records:front(-1.93,3.65,'brick','#834434','#163c36','#ffbf60','#302816'),
  den:front(0,5.84,'brick','#833f32','#492927','#ffd095','#ffe0b6'),
  artist:front(1.89,4.28,'stone','#aca398','#201f26','#f8f0dc','#262329'),
  gig1:front(-.38,4.46,'metal','#324756','#162437','#88e9fc','#95e7fb'),

  gig2:front(0,3.86,'brick','#332c30','#19171b','#ff534d','#ff7061'),
  equipment:front(1.85,4.24,'metal','#445369','#162332','#77e2ff','#90ebff'),
  press:front(0,4.03,'tile','#416460','#23434a','#a9efde','#fef3ce'),
  stage:front(-1.85,3.7,'metal','#322c45','#24202c','#bc96ff','#fff6fb'),
  gig5:front(.27,4.71,'metal','#884536','#302d31','#ffa453','#211d22'),

  gig3:front(0,3.44,'boards','#bb6744','#60403b','#ff9b61','#ffefc2'),
  home:front(-1.85,3.56,'boards','#659999','#34645f','#a3f5cf','#eaffda'),
  radio:front(0,3.91,'tile','#c37346','#24445a','#ffca79','#fdf0cf'),
  estate:front(1.85,3.94,'boards','#bba884','#463b40','#ffe1a6','#ffe2a7'),
  gig4:front(0,3.32,'stone','#6b7151','#233e33','#9bd087','#fcf2cf'),

  gig6:front(0,4.07,'stone','#735273','#292240','#f0bddd','#ffe7bd'),
  business:front(1.82,3.82,'metal','#414247','#262329','#e6fb62','#1d1e1b'),
  archive:front(0,4.23,'tile','#345269','#282142','#80dfff','#ffcd96'),
  dates:front(-1.84,3.95,'tile','#596476','#242845','#ffae52','#f2f0c8'),
  gig7:front(0,3.66,'metal','#5d584d','#2d2a35','#ffcf47','#ffe45e')
}
