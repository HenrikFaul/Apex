/* A hosszú túrák jellege: mennyire a valódi út. A játék pályakártyája, főmenüje és a kezdőoldal írja ki.
   A tulajdonos döntése (2026-12-25): a rövidített túrák és a szakaszversenyek maradnak, de látszódjon, melyik micsoda. */
const ROVID="Rövidített túra",SAJAT="Valódi helyek, szabadon rajzolt út",VALODI="Valódi út, valódi hosszban",szakasz=n=>"Szakaszverseny "+n+"/4, valódi út";
export const JELLEG={dolomiti:ROVID,helvetia:ROVID,nippon:ROVID,garda:SAJAT,"garda-rovid":SAJAT,rio:VALODI,tatrak:VALODI,tatra1:szakasz(1),tatra:szakasz(2),tatra3:szakasz(3),tatra4:szakasz(4)};
