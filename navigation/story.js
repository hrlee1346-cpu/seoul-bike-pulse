"use strict";
// A page has one primary follow-up. The original observations remain available for audit.
const AnalysisStory = (() => {
  function render(box, story) {
    box.querySelector(':scope > .local-finding')?.remove();
    const previous=box.querySelector(':scope > .story-grid, :scope > details > .story-grid');
    const facts=box.querySelector('.pulse-insight-list');
    let details=box.querySelector(':scope > details');
    if (!story) {
      previous?.remove();
      if (facts && details?.contains(facts)) details.before(facts);
      box.classList.remove('story-card');
      return;
    }
    const [question,decision,need,label,href]=story;
    const grid=document.createElement('div');
    grid.className='story-grid';
    for (const [i,heading] of ['무엇을 비교했나','결과','더 살펴볼 점'].entries()){
      const col=document.createElement('div'), title=document.createElement('strong'), text=document.createElement('p');
      title.textContent=heading;
      text.textContent=[question,decision,need][i];
      col.append(title,text);
      if(i===2 && href){
        const next=document.createElement('a');
        next.setAttribute('href',href);
        next.textContent=label+' →';
        col.append(next);
      }
      grid.append(col);
    }
    if (previous) previous.replaceWith(grid);
    else box.querySelector('header,h2,h3,.status-heading').after(grid);
    box.classList.add('story-card');
    if(!facts)return;
    if(!details){
      details=document.createElement('details');
      details.append(document.createElement('summary'));
      box.append(details);
    }
    const summary=details.querySelector('summary');
    summary.textContent='근거 수치와 해석 기준';
    const compact=!archiveMode && document.getElementById('diagnosisTour').hidden &&
      (box.matches('.lens-summary') || box.id==='pulseAdvice');
    if(!previous)details.open=!compact;
    if(compact){
      const result=document.createElement('p');
      result.className='local-finding';
      result.textContent=decision;
      details.before(result);
      grid.children[1].remove();
      grid.classList.add('reading-notes');
      details.append(grid);
      summary.textContent='근거와 비교 방법';
    }else if(grid.parentElement===details)details.before(grid);
    summary.after(facts);
    const extra=details.querySelector(':scope > a');
    if(extra && extra.getAttribute('href')===href)extra.hidden=true;
  }
  return {render};
})();
