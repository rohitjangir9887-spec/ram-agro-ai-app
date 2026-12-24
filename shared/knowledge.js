// Small reviewed reference index. This is not a full-PDF ingestion pipeline.
const manual='https://www.manage.gov.in/nf/studymaterials/KrishiSakhis/Inputs%20used%20in%20NF/Inputs%20used%20in%20NF-%20Hindi.pdf';
export const REFERENCES=[
 {id:'manage-beejamrit',terms:'beejamrit बीजामृत seed बीज treatment उपचार natural farming प्राकृतिक खेती',text:'MANAGE training manual, page 3: Beejamrit seed treatment uses 20 L water, 5 kg cow dung, 5 L cow urine, 50 g lime and a handful of rhizosphere soil. Coat seeds and dry before sowing; delicate seeds are dipped briefly. This is a batch recipe, not a field or spray rate.',url:manual+'#page=3'},
 {id:'nmnf',terms:'natural farming प्राकृतिक खेती jeevamrit ghan neemastra dashparni जीवामृत नीमास्त्र दशपर्णी',text:'National Mission on Natural Farming guidelines, page 2: natural farming integrates livestock, farm-made inputs, diverse cropping, residue mulch and biodiversity. The guidelines mention Beejamrit, Jeevamrit, Ghan Jeevamrit, Neemastra and Dashparni; they do not establish one universal dose.',url:'https://www.manage.gov.in/nf/NMNF-Guidelines.pdf#page=2'},
 {id:'manage-videos',terms:'video वीडियो विधि प्राकृतिक नीमास्त्र जीवामृत पंचगव्य छाछ training',text:'MANAGE official training video directory includes preparation of solid and liquid Jeevamrit, Neemastra, sour buttermilk, Panchagavya and trap use. Follow the programme guidance for the relevant crop.',url:'https://www.manage.gov.in/NaturalFarming/VideoLinks.aspx'}
];
export function retrieveReferences(query){
 const tokens=String(query||'').toLowerCase().split(/[\s,?.।]+/u).filter(x=>x.length>1);
 return REFERENCES.map(r=>({...r,score:tokens.filter(t=>r.terms.toLowerCase().includes(t)).length})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
}
