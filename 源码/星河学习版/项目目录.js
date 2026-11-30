((root) => {
  'use strict';
  const categories = ['全部', '数值分类', '类别特征', '回归预测', '图像识别', '聚类', '大模型与 Agent', '评估与验证'];
  const html = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ui = {query:'', category:'全部', scroll:0, last:''};
  const group = {digits:'图像识别','qa-project':'大模型与 Agent','iris-three':'数值分类','regression-robust':'回归预测','cluster-audit':'聚类','validation-audit':'评估与验证'};

  function mount(container, projects, scroller, nameForNode) {
    const items = projects.map(p => ({...p, category:p.category || group[p.id]}));
    const taskTypes = [...new Set([...categories,...items.map(item=>item.category).filter(Boolean)])];
    container.innerHTML = `
      <section class="project-atlas" aria-label="项目目录">
        <div class="project-intro"><h2>用同一份数据检验不同方法</h2><p>选择一个任务，先预测，再查看模型用到的证据。</p><button type="button" class="btn studio-index-link" data-open-studios>进入算法研习室 →</button></div>
        <div class="project-toolbar">
          <label for="projectSearch">搜索项目<input id="projectSearch" type="search" placeholder="试试「单车」或「决策树」"></label>
          <button id="projectFilters" class="btn" type="button" aria-haspopup="dialog">任务筛选</button>
        </div>
        <div class="project-list-heading"><p role="status" data-atlas-count></p><button class="btn" hidden type="button" data-atlas-clear>清除筛选</button></div>
        <ul class="project-list" data-atlas-list></ul>
        <dialog class="project-sheet" aria-labelledby="projectFilterTitle">
          <div class="project-grip"><button type="button" class="project-handle" aria-label="关闭筛选，也可向下拖动"></button></div>
          <header><h2 id="projectFilterTitle">按任务筛选</h2><button class="btn" value="close" data-sheet-close type="button">关闭</button></header>
          <fieldset><legend>任务类型</legend>${taskTypes.map(category => '<label><input type="radio" name="projectType" value="'+html(category)+'"> <span>'+html(category)+'</span></label>').join('')}</fieldset>
          <button class="btn primary" type="button" data-sheet-apply>查看项目</button>
        </dialog>
      </section>`;
    const search = container.querySelector('#projectSearch');
    const filter = container.querySelector('#projectFilters');
    const sheet = container.querySelector('dialog');
    const handle = container.querySelector('.project-handle');
    const list = container.querySelector('[data-atlas-list]');
    const count = container.querySelector('[data-atlas-count]');
    const clear = container.querySelector('[data-atlas-clear]');
    const apply = sheet.querySelector('[data-sheet-apply]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let gesture = null;
    let closing = 0;
    let skipClick = false;

    function filtered(category) {
      const words = ui.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      return items.filter(item => {
        const searchable = [item.title,item.description,item.category,item.source,item.id,...item.nodes.map(nameForNode)].join(' ').toLocaleLowerCase();
        return (category === '全部' || item.category === category) && words.every(word => searchable.includes(word));
      });
    }
    function render() {
      const visible = filtered(ui.category);
      filter.textContent = ui.category === '全部' ? '任务筛选' : ui.category+' · 筛选';
      count.textContent = visible.length ? visible.length+' / '+projects.length+' 个项目' : '没有匹配项目';
      clear.hidden = !ui.query && ui.category === '全部';
      list.innerHTML = visible.map(item => `<li>
        <button class="project-card" type="button" data-study-project="${html(item.id)}">
          <span class="project-card-body"><span class="project-card-type">${html(item.category)}</span>
          <strong>${html(item.title)}</strong><span class="project-card-desc">${html(item.description)}</span></span>
          <span class="project-card-arrow" aria-hidden="true">→</span>
        </button>
      </li>`).join('');
    }

    function setApplyLabel() {
      const selected = sheet.querySelector('input:checked');
      apply.textContent = '查看 '+filtered(selected.value).length+' 个项目';
    }
    function close() {
      clearTimeout(closing);
      if (sheet.open) sheet.close();
      sheet.classList.remove('is-closing','is-dragging');
      sheet.style.removeProperty('--sheet-drag');
      filter.focus({preventScroll:true});
    }
    function open() {
      sheet.querySelectorAll('input').forEach(input => { input.checked=input.value===ui.category; });
      setApplyLabel();
      sheet.showModal();
      sheet.querySelector('input:checked').focus({preventScroll:true});
    }
    search.value=ui.query;
    search.addEventListener('input', () => { ui.query=search.value; render(); });
    filter.onclick=open;
    clear.onclick=() => { ui.query='';ui.category='全部';search.value='';render();search.focus(); };
    sheet.querySelector('[data-sheet-close]').onclick=close;
    sheet.addEventListener('cancel', e => { e.preventDefault();close(); });
    sheet.addEventListener('change', setApplyLabel);
    apply.onclick=() => {
      ui.category=sheet.querySelector('input:checked').value;
      render();
      close();
    };
    handle.onclick=() => { if (!skipClick) close(); skipClick=false; };
    handle.addEventListener('pointerdown', e => {
      if (e.button!==0 || !e.isPrimary || !matchMedia('(max-width: 720px)').matches || !handle.setPointerCapture) return;
      skipClick=false;
      gesture={id:e.pointerId,start:e.clientY,delta:0};
      handle.setPointerCapture(e.pointerId);
      sheet.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', e => {
      if (e.pointerId!==gesture?.id) return;
      gesture.delta=e.clientY-gesture.start;
      const delta=gesture.delta;
      if (Math.abs(delta)>5) skipClick=true;
      if (!reduced.matches) sheet.style.setProperty('--sheet-drag',(delta<0?Math.max(-20,delta*0.22):delta)+'px');
    });
    function finish(e) {
      if (e.pointerId!==gesture?.id) return;
      const dismiss=e.type==='pointerup' && gesture.delta>Math.min(125,sheet.offsetHeight*0.27);
      gesture=null;
      sheet.classList.remove('is-dragging');
      if (dismiss && !reduced.matches) {
        sheet.classList.add('is-closing');
        sheet.style.setProperty('--sheet-drag','100%');
        closing=setTimeout(close,220);
      } else {
        sheet.style.removeProperty('--sheet-drag');
        if (dismiss) close();
      }
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type,finish);
    list.addEventListener('click', e => {
      const card=e.target.closest('[data-study-project]');
      if (card) ui.last=card.dataset.studyProject;
    });
    render();
    scroller.scrollTop=ui.scroll;
    return {
      focus() {
        list.querySelector('[data-study-project="'+ui.last+'"]')?.focus({preventScroll:true});
      },
      destroy() {
        ui.scroll=scroller.scrollTop;
        clearTimeout(closing);
        if(sheet.open)sheet.close();
      },
    };
  }
  root.ProjectAtlas={mount};
})(window);
