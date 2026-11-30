((root) => {
  'use strict';
  const numeric = ['knn', 'tree', 'features', 'metrics'];
  const regression = ['linreg', 'ridge', 'knn', 'metrics'];
  const cases = [
    {id:'wine', title:'葡萄酒品种鉴别', category:'数值分类', source:'Wine · Aeberhard & Forina (1992)', doi:'10.24432/C5PC7J',
      description:'用 13 项化验数值识别同一产区的葡萄品种。', fields:['酒精','苹果酸','灰分','灰分碱度','镁','总酚','黄酮','非黄烷类酚','原花青素','色强度','色调','OD280/OD315','脯氨酸'],
      labels:{1:'品种 1',2:'品种 2',3:'品种 3'}, bayes:true, nodes:[...numeric,'naivebayes'],
      task:'先关闭 KNN 标准化。原始量纲下，脯氨酸的数值跨度远大于色调。再开启标准化，看看同一酒样的近邻有没有被换掉。',
      limit:'样本来自意大利同一地区，标签是三个葡萄品种编号，效果不能外推至其他产区。'},
    {id:'seeds', title:'小麦籽粒分选', category:'数值分类', source:'Seeds · Charytanowicz 等 (2010)', doi:'10.24432/C5H30K',
      description:'根据籽粒轮廓的七个测量值区分三种小麦。', fields:['面积','周长','紧实度','籽粒长度','籽粒宽度','不对称系数','腹沟长度'],
      labels:{1:'Kama',2:'Rosa',3:'Canadian'}, nodes:numeric,
      task:'先把树深设为 1，看哪几种籽粒会被合在同一片叶子。提高树深后，从混淆矩阵点回刚才分错的一类。',
      limit:'紧实度由面积和周长算出，距离模型中的这三列可能重复强调相近的外形信息。'},
    {id:'glass', title:'玻璃材质识别', category:'数值分类', source:'Glass Identification · German (1987)', doi:'10.24432/C5WW2P',
      description:'根据折射率及成分含量，预测玻璃的六个类别。', fields:['折射率','钠','镁','铝','硅','钾','钙','钡','铁'],
      labels:{1:'浮法建筑窗玻璃',2:'非浮法建筑窗玻璃',3:'浮法车窗玻璃',5:'容器',6:'餐具',7:'灯具'}, nodes:[...numeric,'imbalance'],
      task:'对照准确率和宏 F1，再找到支持样本较少的那一行。只有少量样本的类别，错两三个就可能大幅改变该类分数。',
      limit:'样本编号已删除。原数据未观察到编号 4 的类别。结果用于学习多分类评估。'},
    {id:'banknote', title:'纸币图像特征鉴别', category:'数值分类', source:'Banknote Authentication · Lohweg (2012)', doi:'10.24432/C55P57',
      description:'根据图像小波变换后的四项统计量，区分数据集的两类样本。', fields:['方差','偏度','峰度','熵'],
      labels:{0:'类别 0',1:'类别 1'}, nodes:numeric,
      task:'找到树和 KNN 判断不同的样本。树的第一道阈值用了哪一项统计量？邻居各自属于哪一类？',
      limit:'数据集提供的是统计量而非原始图片。沿用原始标签编号，实验结果仅用于学习分类。'},
    {id:'cars', title:'汽车接受度评级', category:'类别特征', source:'Car Evaluation · Bohanec (1988)', doi:'10.24432/C5JP48',
      description:'根据费用、容纳人数和安全等级，复现规则生成的四档评价。', fields:['购置费用','维护费用','车门数','乘员数','行李空间','安全等级'],
      labels:{unacc:'不可接受',acc:'可接受',good:'良好',vgood:'很好'}, nodes:[...numeric,'imbalance'],
      task:'把树深降到 2，看相同安全等级的车会不会仍被分成不同档。观察独热特征上的 0.5 阈值相当于在问什么。',
      limit:'原标签由专家规则模型生成。输入使用训练集建立的独热编码，距离只比较类别匹配。此案例不能用于实际购车评级。'},
    {id:'tic-tac-toe', title:'井字棋终局判断', category:'类别特征', source:'Tic-Tac-Toe Endgame · Aha (1991)', doi:'10.24432/C5688J',
      description:'同一张终局棋盘上比较近邻、决策树与三连线规则。', fields:['左上','上中','右上','左中','中央','右中','左下','下中','右下'],
      labels:{negative:'X 未赢',positive:'X 获胜'}, board:true, nodes:numeric,
      task:'找出一张规则与树判断不同的棋盘。观察树的判断路径有没有检查成线所需的三个格子。',
      limit:'数据只包含合法终局，X 先手。规则基线直接读取八条可能的连线，适用于已知规则的这项任务。'},
    {id:'bike', title:'共享单车日需求预测', category:'回归预测', source:'Bike Sharing · Fanaee-T (2013)', doi:'10.24432/C5W894',
      description:'用天气和日历字段估计当天租借量，按时间留出最后一段。', fields:['归一化气温','归一化湿度','归一化风速','工作日','天气等级','季节'],
      chronological:true, unit:'次租借', nodes:[...regression,'leakage','split'],
      task:'选择误差最大的一天，比较岭回归的各项贡献和最近几天的租借量。训练集中真有类似的日子吗？',
      limit:'仅使用 UCI 的日表，保留原时间顺序。目标为总租次，删除可相加得到目标的会员和临时用户两列。天气来自当天观测，用于教学回测。'},
    {id:'mpg', title:'汽车燃油经济性估计', category:'回归预测', source:'Auto MPG · Quinlan (1993)', doi:'10.24432/C5859H',
      description:'用重量、马力等字段估计每加仑能行驶多少英里。', fields:['气缸数','排量','马力','车重','加速时间','车型年份'],
      unit:'mpg', nodes:[...regression,'features'],
      task:'改变岭回归的 λ，观察模型在同一辆重车上的贡献拆分和测试 MAE。再检查近邻的真实 mpg 是否集中。',
      limit:'剔除六条马力缺失记录。保留选定的六个输入，车型名称和产地均未进入模型。'},
    {id:'abalone', title:'鲍鱼壳轮数估计', category:'回归预测', source:'Abalone · Nash 等 (1994)', doi:'10.24432/C55C7W',
      description:'用壳长、直径和重量等测量值估计壳轮数。', fields:['壳长','直径','高度','整重','去壳后重量','内脏重','壳重'],
      limited:true, unit:'轮', nodes:regression,
      task:'点开最大误差测试样本，观察模型是否把极端壳轮数拉向训练集常见范围。改变 k 会怎样？',
      limit:'本实验保留七个数值字段、舍弃类别字段，固定抽取 1400 条教学记录。原资料给出的年龄换算为轮数 + 1.5 岁。'},
    {id:'spambase', title:'垃圾邮件特征分类', category:'数值分类', source:'Spambase · Hopkins 等 (1999)', doi:'10.24432/C53G6X',
      description:'用词频和连续大写长度统计区分普通邮件和垃圾邮件。', fields:['free 词频','you 词频','money 词频','hp 词频','george 词频','cs 词频','连续大写平均长','连续大写最大长','连续大写总长'],
      labels:{0:'普通邮件',1:'垃圾邮件'}, limited:true, nodes:[...numeric,'imbalance'],
      task:'在矩阵中点击「普通邮件 → 垃圾邮件」找一次误拦，比较树阈值和邻居。为什么训练来源中的专有词会影响另一批人的邮件？',
      limit:'固定分层抽取约 1400 条，使用原始 57 项统计量中的 9 项，不含邮件正文。原数据包含采集者特有的词频信号。'},
  ];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const formatter = new Intl.NumberFormat('zh-CN', {maximumFractionDigits:4});
  const number = value => value === null ? '未定义' : formatter.format(value);
  const percent = value => (value * 100).toFixed(1) + '%';
  const cellNames = {x:'X', o:'O', b:'空'};
  const examples = {
    wine:['特征缩放为何改变 KNN','https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html'],
    bike:['单车预测的时间特征工程','https://scikit-learn.org/1.8/auto_examples/applications/plot_cyclical_feature_engineering.html'],
    mpg:['岭回归系数如何随惩罚变化','https://scikit-learn.org/1.5/auto_examples/linear_model/plot_ridge_coeffs.html'],
    glass:['从混淆矩阵定位错分','https://scikit-learn.org/stable/auto_examples/model_selection/plot_confusion_matrix.html'],
  };
  const states = new Map();

  function mount(host, id) {
    const spec = cases.find(item => item.id === id);
    const data = root.ClassicData[id];
    const reference = examples[id];
    if (!states.has(id)) states.set(id, {sample:0, metric:0, settings:{k:5, depth:4, scaled:true, lambda:10}, models:null});
    const state = states.get(id);
    const exp = state.exp ??= root.ClassicEngine.setup(spec, data.rows);
    const label = code => spec.labels[exp.keys[code]];
    const value = n => number(n) + (spec.unit ? ' ' + spec.unit : '');
    const split = spec.chronological
      ? '按日序划分，最晚的 ' + exp.test.length + ' 天只用于测试。'
      : (spec.labels ? '各类别内固定种子划分。' : '固定种子划分。');
    host.innerHTML = `
      <article class="classic-exp" data-classic-exp="${id}">
        <div class="classic-intro">
          <div><h2>动手前，先猜一个结果</h2><p>${esc(spec.task)}</p></div>
          <dl class="classic-counts"><div><dt>训练</dt><dd>${exp.train.length}</dd></div><div><dt>留出测试</dt><dd>${exp.test.length}</dd></div></dl>
        </div>
        <fieldset class="classic-controls"><legend>模型设置</legend>
          <label>邻居数 k <select data-c-param="k"><option>1</option><option>3</option><option>5</option><option>9</option><option>15</option></select></label>
          ${spec.labels
            ? '<label>树最大深度 <select data-c-param="depth"><option>1</option><option>2</option><option>4</option><option>6</option><option>8</option></select></label>'
            : '<label>岭惩罚 λ <select data-c-param="lambda"><option>0.1</option><option>1</option><option>10</option><option>100</option></select></label>'}
          <label class="classic-check"><input type="checkbox" data-c-param="scaled"> KNN 距离标准化</label>
          <button class="btn primary" data-c-run>重新计算</button>
          <span data-c-status role="status"></span>
        </fieldset>
        <div class="classic-inspection">
          <section class="classic-sample">
            <h2>留出样本</h2>
            <label>选择数据行 <select data-c-sample>${exp.test.map((i,n) => '<option value="'+n+'">#'+exp.rows[i][0]+(exp.rows[i][1]?' · '+esc(exp.rows[i][1]):'')+'</option>').join('')}</select></label>
            <div class="classic-actions">
              <button class="btn" data-c-walk="-1" aria-label="上一条留出样本">← 上一条</button><button class="btn" data-c-walk="1" aria-label="下一条留出样本">下一条 →</button>
              <button class="btn" data-c-find>${spec.labels?'找判断分歧':'找最大绝对误差'}</button>
            </div>
            <p class="classic-finding" data-c-finding role="status"></p>
            <div data-c-input></div>
          </section>
          <section class="classic-evidence">
            <h2>同样本，逐个对照</h2>
            <p aria-live="polite" data-c-verdict></p>
            <div data-c-results></div>
          </section>
        </div>
        <section class="classic-score">
          <h2>全体留出样本</h2>
          <p>${esc(split)} ${spec.labels?'准确率看整体，宏 F1 让每个类别权重相同。':'MAE 是平均绝对误差，RMSE 会更强调大误差。'}</p>
          <div data-c-summary></div>
          ${spec.labels ? '<label>查看模型的混淆矩阵 <select data-c-metric></select></label><div data-c-matrix></div>' :
            '<label>查看实测与预测的散点图 <select data-c-metric></select></label><figure class="classic-reg-chart"><canvas width="640" height="340" role="img" aria-label="横轴实测值、纵轴预测值、对角线代表无误差"></canvas><figcaption>点越远离虚线，误差越大。点击一个点，或用「留出样本」列表回查。</figcaption></figure>'}
        </section>
        <details class="classic-source"><summary>数据来源、取样与局限</summary>
          <p>${esc(spec.limit)}</p><p>${esc(split)} 独热类别、均值、标准差及模型参数均从训练集得到。KNN 可切换标准化，岭回归固定使用训练集标准化。${spec.labels?'投票平局时取编码靠前的类别。':''} 用这组留出结果反复调参时，需要另外保留一组未参与选参的样本来评估最终模型。</p>
          <p><a href="${esc(data.page)}" target="_blank" rel="noopener">${esc(spec.source)}</a> · ${esc(data.file)} · 原表 ${data.originalRows} 行 · <a href="https://doi.org/${spec.doi}" target="_blank" rel="noopener">DOI</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>
          ${reference ? '<p><a href="'+reference[1]+'" target="_blank" rel="noopener">scikit-learn 案例 · '+reference[0]+'</a></p>' : ''}
        </details>
      </article>`;
    const el = selector => host.querySelector(selector);
    const status = el('[data-c-status]');
    const finding = el('[data-c-finding]');
    const sampleSelect = el('[data-c-sample]');
    const metricSelect = el('[data-c-metric]');
    const chart = el('canvas');
    let plotted = [];
    const controls = [...host.querySelectorAll('[data-c-param]')];
    for (const control of controls) {
      const setting = state.settings[control.dataset.cParam];
      if (control.type === 'checkbox') control.checked = setting;
      else control.value = setting;
      control.addEventListener('change', () => { status.textContent = '设置已更改，重新计算后更新结果。'; });
    }

    function detail(method, result) {
      if (result.near) {
        const neighbors = result.near.map(item => '<li><span>#'+exp.rows[item.i][0]+'</span><span>距离 '+number(item.d)+'</span><strong>'+
          esc(spec.labels ? label(exp.y[item.i]) : value(exp.y[item.i]))+'</strong></li>').join('');
        return '<p>'+(state.settings.scaled?'使用训练集标准化后的欧氏距离。':'使用编码后原值计算欧氏距离。')+' '+(spec.labels?'逐个累加类别票数。':'取这组邻居的目标均值。')+'</p>'+
          (spec.labels?'<p>票数 · '+exp.keys.map((_,index)=>esc(label(index))+' '+result.votes[index]+' 票').join(' · ')+'</p>':'')+
          '<ol class="classic-neighbors">'+neighbors+'</ol>';
      }
      if (method.id === 'tree') {
        return (result.path.length ? '<ol>'+result.path.map(step => '<li>'+esc(exp.names[step.f])+' <strong>'+number(step.v)+'</strong> '+(step.left?'≤':'>')+' '+number(step.t)+' → '+(step.left?'左':'右')+'；Gini 下降 '+number(step.gain)+'</li>').join('')+'</ol>' : '<p>根节点直接作为叶节点。</p>') +
          '<p>叶节点 '+result.leaf.n+' 条训练记录 · '+exp.keys.map((_,i)=>esc(label(i))+' '+result.leaf.counts[i]+' 条').join(' · ')+'</p>';
      }
      if (method.id === 'ridge') {
        const contributions = result.contributions.map((v,i)=>[exp.names[i],v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
        return '<p>截距 '+number(result.intercept)+' 加上各项「标准化值 × 系数」。</p><ul>'+contributions.map(([k,v])=>'<li>'+esc(k)+' <strong>'+(v>0?'+':'')+number(v)+'</strong></li>').join('')+'</ul>';
      }
      if (method.id === 'bayes') {
        return '<p>类别先验与每一列的高斯似然相乘，取归一化得分最高的一类。</p><ul>'+result.scores.map(s=>'<li>'+esc(label(s.label))+' '+percent(s.probability)+'</li>').join('')+'</ul>';
      }
      if (method.id === 'rule') {
        return '<p>'+(result.line ? 'X 连线经过 '+result.line.map(i=>spec.fields[i]).join('、') : '检查八条可能的连线，均未找到三个 X。')+'</p>';
      }
      return '<p>对每一条测试记录都给出训练集目标均值。</p>';
    }

    function renderSample() {
      const i = exp.test[state.sample];
      const row = exp.rows[i];
      const truth = spec.labels ? label(exp.y[i]) : value(exp.y[i]);
      sampleSelect.value = state.sample;
      const outputs = state.models.map(model => model.predictions[state.sample]);
      const rule = outputs.find(result => result.line);
      const openFeatures = el('[data-c-input] details')?.open ?? !matchMedia('(max-width: 720px)').matches;
      const view = spec.board ? '<div class="classic-board" role="group" aria-label="留出样本井字棋盘">'+row[2].map((cell,f)=>'<span class="'+(rule?.line.includes(f)?'winning':'')+'" aria-label="'+spec.fields[f]+' '+cellNames[cell]+'">'+(cell==='b'?'·':cellNames[cell])+'</span>').join('')+'</div>' :
        '<details class="classic-input-features" '+(openFeatures?'open':'')+'><summary>原始特征 · '+row[2].length+' 项</summary><dl class="classic-features">'+row[2].map((raw,f)=>'<div><dt>'+esc(spec.fields[f])+'</dt><dd>'+esc(typeof raw==='number'?number(raw):raw)+'</dd></div>').join('')+'</dl></details>';
      el('[data-c-input]').innerHTML = view;
      const differences = spec.labels ? new Set(outputs.map(item=>item.label)).size : null;
      el('[data-c-verdict]').textContent = '样本 #' + row[0] + ' · 真实值 ' + truth +
        (differences === null ? '' : differences === 1 ? ' · 当前模型判断一致' : ' · 当前模型判断有分歧');
      const opened = new Set([...host.querySelectorAll('[data-c-results] details[open]')].map(details=>details.dataset.cModel));
      const existing = Boolean(el('[data-c-results]').firstElementChild);
      el('[data-c-results]').innerHTML = state.models.map((method, n) => {
        const r = outputs[n];
        const prediction = spec.labels ? label(r.label) : value(r.value);
        const annotation = spec.labels ? (r.label===exp.y[i]?'预测正确':'与真实标签不同') : '预测 − 真实 = '+value(r.value-exp.y[i]);
        return '<details class="classic-model" data-c-model="'+method.id+'" '+((existing?opened.has(method.id):n<2)?'open':'')+
          '><summary><span>'+esc(method.name)+'</span><strong>'+esc(prediction)+'</strong></summary><div><p class="classic-annotation">'+esc(annotation)+'</p>'+detail(method,r)+'</div></details>';
      }).join('');
    }

    function renderMatrix() {
      const m = state.models[state.metric];
      const head = exp.keys.map((_,i)=>'<th scope="col">'+esc(label(i))+'</th>').join('');
      const rows = m.metrics.matrix.map((r,a)=>'<tr><th scope="row">'+esc(label(a))+'</th>'+r.map((n,p)=>'<td>'+
        (n?'<button type="button" class="'+(a===p?'hit':'miss')+'" data-c-cell="'+a+','+p+'" aria-label="'+esc('真实 '+label(a)+' · 预测 '+label(p)+' · '+n+' 条，跳转到样本')+'">'+n+'</button>':'<span>0</span>')+'</td>').join('')+'</tr>').join('');
      el('[data-c-matrix]').innerHTML = '<div class="classic-table-scroll" tabindex="0"><table><caption>'+m.name+' · 行是真实类别，列是预测类别</caption><thead><tr><th scope="col">真实 / 预测</th>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
    }

    function renderChart() {
      const ctx = chart.getContext('2d');
      if (!ctx) return;
      const samples = exp.test.map((i,n)=>[exp.y[i],state.models[state.metric].predictions[n].value]);
      const values = samples.flat();
      const low = Math.min(...values), high = Math.max(...values);
      const span = high-low || 1;
      const x = v => 62 + (v-low)/span*537;
      const y = v => 288 - (v-low)/span*248;
      ctx.clearRect(0,0,chart.width,chart.height);
      ctx.strokeStyle='#3b5b75';
      ctx.fillStyle='#d1e0ef';
      ctx.font='16px sans-serif';
      for (let j=0;j<=4;j++) {
        const v=low+span*j/4;
        ctx.beginPath();
        ctx.moveTo(x(v),y(low));ctx.lineTo(x(v),y(high));
        ctx.moveTo(x(low),y(v));ctx.lineTo(x(high),y(v));
        ctx.stroke();
        ctx.textAlign='right';ctx.fillText(number(Math.round(v*10)/10),54,y(v)+5);
        ctx.textAlign='center';ctx.fillText(number(Math.round(v*10)/10),x(v),y(low)+21);
      }
      ctx.textAlign='left';ctx.fillText('预测值',20,23);
      ctx.textAlign='center';ctx.fillText('实测值 · '+spec.unit,325,330);
      ctx.strokeStyle='#f0d29a';
      ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(x(low),y(low));ctx.lineTo(x(high),y(high));ctx.stroke();ctx.setLineDash([]);
      plotted=samples.map(([truth,prediction])=>[x(truth),y(prediction)]);
      plotted.forEach(([cx,cy])=>{
        ctx.fillStyle='#78c8c3b0';
        ctx.beginPath();ctx.arc(cx,cy,3.2,0,Math.PI*2);ctx.fill();
      });
      const [cx,cy]=plotted[state.sample];
      ctx.fillStyle='#fff3bf';ctx.beginPath();ctx.arc(cx,cy,7,0,Math.PI*2);ctx.fill();
    }

    const renderEvaluation = spec.labels ? renderMatrix : renderChart;
    function renderMetrics() {
      const headings = spec.labels ? ['准确率','宏 F1'] : ['MAE','RMSE','R²'];
      el('[data-c-summary]').innerHTML = '<div class="classic-table-scroll"><table><thead><tr><th scope="col">方法</th>'+headings.map(h=>'<th scope="col">'+h+'</th>').join('')+
        '</tr></thead><tbody>'+state.models.map(m=>'<tr><th scope="row">'+esc(m.name)+'</th>'+
          (spec.labels?[percent(m.metrics.accuracy),percent(m.metrics.f1)]:[value(m.metrics.mae),value(m.metrics.rmse),number(m.metrics.r2)]).map(text=>'<td>'+esc(text)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
      if (metricSelect) {
        metricSelect.innerHTML = state.models.map((m,i)=>'<option value="'+i+'">'+esc(m.name)+'</option>').join('');
        metricSelect.value = state.metric;
        renderEvaluation();
      }
    }

    let pending = 0;
    const runButton = el('[data-c-run]');
    function run() {
      for (const control of controls) state.settings[control.dataset.cParam] = control.type==='checkbox' ? control.checked : Number(control.value);
      state.models = exp.run(state.settings);
      renderSample();
      renderMetrics();
      finding.textContent = '';
      status.textContent = '已计算 '+exp.test.length+' 条留出样本。';
      runButton.disabled = false;
    }
    function select(i) {
      finding.textContent = '';
      state.sample = i;
      renderSample();
      if (chart) renderChart();
    }
    const wrap = host.firstElementChild;
    wrap.addEventListener('click', e => {
      const target = e.target.closest('button');
      if (!target) return;
      if (target.matches('[data-c-run]')) {
        status.textContent = '正在计算…';
        runButton.disabled = true;
        pending = setTimeout(run, 25);
      } else if (target.dataset.cWalk) {
        select((state.sample + Number(target.dataset.cWalk) + exp.test.length) % exp.test.length);
      } else if (target.matches('[data-c-find]')) {
        if (spec.labels) {
          const first = state.models[0];
          const next = exp.test.map((_,n)=>(n+state.sample+1)%exp.test.length).find(n=>state.models.some(m=>m.predictions[n].label!==first.predictions[n].label));
          if (next !== undefined) select(next);
          finding.textContent = next === undefined ? '所有测试样本的模型判断一致。' : '已定位到模型有分歧的样本。';
        } else {
          const predictions = state.models[0].predictions;
          const misfit = (i,n) => Math.abs(predictions[n].value-exp.y[i]);
          const worst = exp.test.reduce((a,i,n)=>misfit(i,n)>misfit(exp.test[a],a)?n:a,0);
          select(worst);
          finding.textContent = '已定位岭回归误差最大的样本。';
        }
      } else if (target.dataset.cCell) {
        const [a,p] = target.dataset.cCell.split(',').map(Number);
        const model = state.models[state.metric];
        const n = exp.test.map((_,j)=>(j+state.sample+1)%exp.test.length).find(j=>exp.y[exp.test[j]]===a&&model.predictions[j].label===p);
        if (n !== undefined) {
          select(n);
          sampleSelect.focus();
        }
      }
    });
    sampleSelect.addEventListener('change', () => select(Number(sampleSelect.value)));
    metricSelect.addEventListener('change', () => { state.metric=Number(metricSelect.value); renderEvaluation(); });
    chart?.addEventListener('click',e=>{
      if (!plotted.length) return;
      const rect=chart.getBoundingClientRect();
      const x=(e.clientX-rect.left)*chart.width/rect.width, y=(e.clientY-rect.top)*chart.height/rect.height;
      const distance=([a,b])=>(a-x)**2+(b-y)**2;
      const nearest=plotted.reduce((best,point,i)=>distance(point)<distance(plotted[best])?i:best,0);
      if (distance(plotted[nearest])<256) {
        select(nearest);
        sampleSelect.focus();
      }
    });
    if (state.models) {
      renderSample();
      renderMetrics();
    } else run();
    return () => clearTimeout(pending);
  }
  root.ClassicProjects = {cases, mount};
})(typeof window === 'undefined' ? globalThis : window);
