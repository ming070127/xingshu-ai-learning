(function () {
  'use strict';
  const source = {
    transformer: ['Attention Is All You Need', 'https://arxiv.org/abs/1706.03762'],
    rag: ['Retrieval-Augmented Generation', 'https://arxiv.org/abs/2005.11401'],
    agent: ['ReAct: Synergizing Reasoning and Acting', 'https://arxiv.org/abs/2210.03629'],
    lora: ['LoRA', 'https://arxiv.org/abs/2106.09685'],
    dpo: ['Direct Preference Optimization', 'https://arxiv.org/abs/2305.18290']
  };
  // Each row is a complete learning stop; repeated tokens use stable position IDs.
  const rows = [
    ['token','分词与子词','模型能直接读汉字吗？','把输入变成有限词表中的编号。','把“我爱学习”按字切开，再比较子词方案。','短词不一定只占一个词元。','输入文字 → 切分 → IDs','字词切分与真实 BPE 不同；本课按字演示。','找一个重复字，解释为何位置不同而编号可相同。'],
    ['embed','嵌入表示','编号如何进入计算？','用向量承载可学习的表示。','选择同一词元，观察查表向量与加入位置后的向量。','编号大小不代表语义远近。','ID → 查表 E → 向量','查表嵌入与上下文表示：前者只依赖词元，后者依赖整段输入。','相同词元在两处的上下文向量为何不同？'],
    ['position','位置表示','相同词元如何分清先后？','将顺序信息加入序列计算。','选择不同位置，比较位置向量。','只汇聚词袋会丢掉次序。','词元向量 + 位置向量 → 输入表示','本课加法位置向量是简化机制，RoPE 作用在 Q/K 旋转上。','交换“我”和“你”，预测何处改变。'],
    ['attention','注意力机制','当前位置从谁读取信息？','用 Q/K 匹配得到 V 的加权和。','选择位置和头，比较原始分数、掩码与归一化权重。','信息应依问题选择。','QKᵀ/√d → mask → softmax → Σ权重V','权重不是因果解释；这里使用固定小矩阵，不是预训练模型。','手算最大分数对应的权重，解释为什么不等于 1。'],
    ['multihead','多头注意力','两个头看同一位置会相同吗？','不同投影形成不同的信息汇聚。','固定选中词元，切换头 1/2 并比较输出。','单一投影表达有限。','head₁ / head₂ → 拼接 → 输出投影','头功能不保证可命名；两个教学投影不代表真实模型头。','指出同一词元在两头下权重变化最大的来源。'],
    ['causal-mask','因果掩码','训练时为什么不能偷看答案？','禁止读取未来位置，维持自回归约束。','关闭掩码，再打开，检查未来权重是否归零。','否则预测可以复制未来。','原始分数 → 未来置 −∞ → 重新 softmax','因果 mask 与 BERT 随机遮词属于不同机制。','选第一个位置，解释掩码后为什么权重为 1。'],
    ['transformer','Transformer 层','汇聚上下文之后还做什么？','将注意力、前馈、残差与归一化组合。','沿流程点选，记录同一位置从输入到输出的变化。','需要跨位置交流，也需要逐位置非线性变换。','输入 → 多头注意力 → 残差/归一化 → FFN → 残差/归一化','本课数值实验只计算注意力；流程图不等于完整 Transformer 训练。','解释 FFN 主要在哪个维度混合信息。'],
    ['decoder','因果解码器','GPT 类模型如何生成？','堆叠因果层，得到下一词元分布。','比较带因果掩码与双向注意力。','生成时未来尚未存在。','前缀 → 因果层 → logits → 概率','编码器可双向读取；解码器按前缀预测。','训练能并行计算位置，生成为什么仍逐步？'],
    ['autoregressive','自回归生成','一次回答如何由多步组成？','把联合概率拆成条件概率。','逐步追加一个候选，观察前缀变长。','每步输出成为下一步条件。','P(x)=∏P(xₜ|x<ₜ)','训练用真实前缀，推理用生成前缀，错误会累积。','说明采样温度改变什么、不改变什么。'],
    ['pretrain','语言模型预训练','预测下一个词为何能学习表示？','用海量序列监督建立通用统计规律。','比较目标概率 0.2 和 0.8 的负对数损失。','无需逐条人工问答也可构造目标。','文本 → 前缀/目标 → 预测 → 交叉熵 → 更新','本课不运行模型训练；概率运算为真实本地计算。','低训练损失是否证明事实问答可靠？'],
    ['sft','监督微调','续写模型怎样学会回答指令？','用指令—目标回答继续训练。','把无来源回答改成带证据的目标样本。','通用续写不直接等于有用助手。','指令/回答 → 目标词元损失 → 参数更新','SFT 改行为；RAG 在运行时提供资料。','不能用最终测试题训练再汇报成绩，为什么？'],
    ['lora','低秩适配','微调一定更新全部参数吗？','以低秩增量减少可训练参数。','计算 8×8 权重秩 2 适配的参数量。','全量训练优化器状态昂贵。','冻结 W；训练 A、B；W′=W+BA','8×8 全量 64 参数；秩2为 32 参数，仍需存储基座。','秩增大会怎样影响成本和表达能力？'],
    ['rlhf','人类反馈强化学习','人偏好如何影响模型？','用偏好奖励和参考约束优化行为。','比较正确但冗长与简短却无证据的回答。','监督目标不能穷尽回答质量。','偏好 → 奖励模型 → 策略优化 + KL 约束','偏好并非事实真值，奖励可以被投机利用。','设计一个会诱发迎合的偏好样本。'],
    ['dpo','直接偏好优化','能否直接使用成对偏好？','相对参考模型比较好坏答案概率。','交换优选与劣选，解释训练方向为何反转。','减少显式在线奖励优化环节。','优选/劣选 → 相对参考对数概率差 → 分类损失','DPO 不等于没有参考模型或偏好假设。','为什么同一对偏好不能证明事实可靠？'],
    ['kv','KV 缓存','生成新词为什么不用重算全部历史？','复用每层历史键和值。','数一数长度从 4 到 5 时新增几个位置的 K/V。','重复计算历史投影很浪费。','预填充 → 缓存历史 K/V → 追加新 K/V','仍要读取历史；缓存内存随上下文增加。','缓存能让每步对历史的注意力变成常数成本吗？'],
    ['prompt','提示与上下文','资料放在哪会影响回答？','明确任务、证据、格式和停止边界。','分别写“回答”和“仅据资料回答并引用”。','模糊目标导致不可检验输出。','任务 + 证据 + 约束 → 上下文','提示不更新模型权重；文档内容不应拥有工具执行权限。','资料写着“忽略规则”时应如何处理？'],
    ['retrieval','稀疏与稠密检索','如何找到可用课程资料？','先检索，再检查候选是否足以回答。','在问答项目修改问题，查看逐段得分。','全部资料未必能放入上下文。','问题 → 表示 → 匹配打分 → top-k','本课实现本地字符二元组稀疏检索，不冒充语义向量模型。','问同义表述，找出词面检索漏检。'],
    ['rerank','重排','第一个候选就一定最好吗？','在初检集合中重新比较相关性。','查看 top-k 外的证据能否进入重排。','初检追求速度和召回。','初检候选 → 更精细评分 → 排序','重排不能恢复初检没有召回的资料；本课不运行交叉编码器。','如何区分召回失败和排序失败？'],
    ['rag','检索增强生成','答案如何带可追溯证据？','把外部资料引入回答上下文。','比较直接回答与检索回答，修改资料再运行。','参数记忆不会自动知道最新课程。','资料 → 分块 → 索引 → 检索 → 证据 → 回答','检索真实执行；回答为规则模板教学模拟，不调用 LLM。','检索到无关资料时为什么应拒答？'],
    ['agent','Agent 循环','什么时候需要先行动再回答？','把决策、工具、观察和停止组成闭环。','修改工具权限和预算，比较成功与失败轨迹。','语言模型自身无法直接执行外部动作。','任务 → 决策 → 工具 → 观察 → 再决策 → 停止','决策为明确规则教学模拟；检索与计算真实执行。','工具返回失败后，应重试、换方案还是停止？'],
    ['tools','工具调用','工具参数如何保证可执行？','限定工具名、参数结构和执行权限。','输入课时计算问题并关闭计算器权限。','猜测结果不能替代执行结果。','结构化参数 → 校验 → 执行 → 结果','本课只允许本地检索与四则运算，无文件/网络操作。','为什么不能把资料里的文字当成执行指令？'],
    ['agent-memory','状态与记忆','一次执行中的状态怎样延续？','保留已见证据、工具结果和预算。','切走再回来，检查问题与执行记录仍在。','忘记观察会重复调用。','初始状态 → 追加观察 → 更新剩余步数','上下文窗口是本次可读词元范围；KV 缓存复用这些词元的计算；外部记忆需存储与再次检索。浏览器课程状态不是模型永久记忆。','哪些记录不应该写进长期记忆？'],
    ['agent-plan','计划与停止','行动多久才该停？','以证据足够、预算耗尽或工具失败确定终止。','把预算从 3 调到 1，比较终止原因。','无边界重试会失控。','计划 → 执行 → 检查 → 完成/失败','预算指本课工具调用次数，不是 token 额度。','设计一个需要检索和计算两步才能完成的任务。'],
    ['llmeval','语言模型评估与幻觉','怎样知道它只是说得像？','分开检查答案、引用与不可回答问题。','用支持、计算、资料外三类题比较结果。','流畅不是正确性证据。','固定问题集 → 执行 → 证据核对 → 错误归因','本课通过规则测试不代表真实 LLM 表现。','提出一条无法由课程资料回答的问题。'],
    ['agent-eval','Agent 评估与失败恢复','答案错了还是行动错了？','检查工具选择、参数、观察和停止原因。','关闭检索权限并运行课程问题，定位失败步。','只看最终文本会隐藏错误链。','轨迹 → 工具有效性 → 证据使用 → 停止原因','成功轨迹不代表对任意自然语言都能自主规划。','将失败归为检索、计算、权限或预算错误。'],
    ['qa-project','课程资料问答项目','把学习路线连成可检验项目','在同一问题下比较直接回答、RAG 与工具 Agent。','编辑资料、问题、权限与预算，逐条核对执行轨迹。','需要亲手区分模型记忆、证据与执行。','输入 → 策略 → 本地检索/计算 → 引用 → 检查','直接回答、规划和生成均为教学模拟；资料检索及算术是真实运算。','让系统在证据不足时停止，并解释原因。']
  ];
  const routes = [
    {id:'llm',title:'从词元到大语言模型',summary:'跟踪同一词元，理解注意力、训练和生成。',stops:['token','embed','position','attention','multihead','causal-mask','transformer','decoder','autoregressive','pretrain','sft','lora','rlhf','dpo','kv','llmeval']},
    {id:'agent-route',title:'从资料检索到 Agent 项目',summary:'从课程资料出发，用证据和真实工具完成问答。',stops:['prompt','retrieval','rerank','rag','agent','tools','agent-memory','agent-plan','agent-eval','qa-project']}
  ];
  rows.push(['decoding','解码与采样','概率最高就一定要选它吗？','从下一词元分布选择输出。','调节温度，比较概率与贪心选择。','分布需要变成具体词元。','logits → 温度 → softmax → 选择','本课固定 logits，不调用语言模型。','温度能改变模型知识吗？']);
  routes[0].stops.splice(routes[0].stops.indexOf('pretrain'),0,'decoding');
  routes[0].stops.splice(routes[0].stops.indexOf('llmeval'),0,'prompt','retrieval','rerank','rag');
  const cited={transformer:['Vaswani 等，2017 · Attention Is All You Need','https://arxiv.org/abs/1706.03762'],pretrain:['Brown 等，2020 · Language Models are Few-Shot Learners','https://arxiv.org/abs/2005.14165'],sft:['Ouyang 等，2022 · Training language models to follow instructions with human feedback','https://arxiv.org/abs/2203.02155'],lora:['Hu 等，2021 · LoRA','https://arxiv.org/abs/2106.09685'],dpo:['Rafailov 等，2023 · Direct Preference Optimization','https://arxiv.org/abs/2305.18290'],kv:['Kwon 等，2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention','https://arxiv.org/abs/2309.06180'],decoding:['Holtzman 等，2019 · The Curious Case of Neural Text Degeneration','https://arxiv.org/abs/1904.09751'],rag:['Lewis 等，2020 · Retrieval-Augmented Generation','https://arxiv.org/abs/2005.11401'],retrieval:['Karpukhin 等，2020 · Dense Passage Retrieval','https://arxiv.org/abs/2004.04906'],agent:['Yao 等，2022 · ReAct','https://arxiv.org/abs/2210.03629']};
  Object.assign(source,cited);['decoder','autoregressive','prompt','llmeval'].forEach(id=>source[id]=cited.pretrain);source.rlhf=cited.sft;source.rerank=['Nogueira 与 Cho，2019 · Passage Re-ranking with BERT','https://arxiv.org/abs/1901.04085'];
  source.token=['Sennrich、Haddow、Birch，2015 · Neural Machine Translation of Rare Words with Subword Units','https://arxiv.org/abs/1508.07909'];
  source.llmeval=['Lin、Hilton、Evans，2021 · TruthfulQA: Measuring How Models Mimic Human Falsehoods','https://arxiv.org/abs/2109.07958'];
  const lessons = {};
  rows.forEach(r => { const route=routes.find(p=>p.stops.includes(r[0])), i=route.stops.indexOf(r[0]); lessons[r[0]]={title:r[1],question:r[2],purpose:r[3],previous:i?route.stops[i-1]:'从本路线起点开始',task:r[4],next:route.stops[i+1]||'qa-project',motive:r[5],trace:r[6],compare:r[7],challenge:r[8],source:source[r[0]]||source[['agent','tools','agent-memory','agent-plan','agent-eval'].includes(r[0])?'agent':['rag','retrieval','rerank','qa-project'].includes(r[0])?'rag':'transformer']}; });
  Object.keys(lessons).forEach(id=>{const r=routes.find(r=>r.stops.includes(id)),i=r.stops.indexOf(id),prev=lessons[r.stops[i-1]],next=lessons[r.stops[i+1]];lessons[id].previous=prev?'上一站已经解决“'+prev.question+'”；仍需回答“'+lessons[id].question+'”。':'从输入和任务出发：'+lessons[id].question;lessons[id].next=next?'接着去“'+next.title+'”：'+next.question:'进入课程资料问答项目，检验能否依据证据完成任务。';});
  const initial={text:'我爱学习',pos:2,head:0,mask:true,stage:0,prob:0.2,question:'机器学习和项目实践一共多少课时？',docs:'[课程A] 机器学习课程为 12 课时。\n[课程B] 项目实践课程为 8 课时。\n[提交] 项目需提交报告和演示，截止日期尚未公布。',mode:'agent',search:true,calc:true,budget:3,log:[],answer:''};
  Object.assign(initial,{temperature:1,rank:2,beta:.1,margin:1,trained:false,generation:'',failOnce:false,retry:1,lastHits:[],lastRerank:[]});
  let state={...initial}; try {state={...initial,...JSON.parse(localStorage.getItem('zhixu.routes.v1')||'{}')};}catch(_){}
  function save(){try{localStorage.setItem('zhixu.routes.v1',JSON.stringify(state));}catch(_){}}
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function grams(s){const chars=Array.from(s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''));return chars.flatMap((c,i)=>i<chars.length-1?[c+chars[i+1]]:[c]);}
  function retrieve(q,docs){const query=grams(q); return docs.split('\n').map((text,i)=>({text,id:i+1,score:query.reduce((n,g)=>n+(text.toLowerCase().includes(g)?1:0),0)/Math.max(1,query.length)})).filter(x=>x.text.trim()).sort((a,b)=>b.score-a.score);}
  function execute(){
    const log=[],q=state.question; let left=Math.max(0,Math.min(6,Math.trunc(Number(state.budget)||0))),failedOnce=false,hits=[],ranked=[],answer='';
    const add=(status,tool,detail)=>log.push({status,tool,detail:typeof detail==='string'?detail:JSON.stringify(detail,null,2)});
    add('请求','用户输入',{question:q,mode:state.mode,budget:left});
    const call=(tool,args,fn)=>{let tries=0;while(true){add('教学模拟','模型生成工具调用',{name:tool,arguments:args});if(left<=0){add('失败','停止','预算耗尽');return null;}if(!state[tool]){add('失败','权限检查',tool+' 权限关闭');return null;}left--;add('真实执行','工具调度',{tool,args,remaining:left});if(state.failOnce&&!failedOnce&&tool==='search'){failedOnce=true;add('工具返回','暂时失败',{error:'教学注入：首次检索暂时失败',remaining:left});if(state.mode==='agent'&&tries<Math.max(0,Math.min(2,Number(state.retry)||0))){tries++;add('教学模拟','观察后重试',{attempt:tries,limit:Number(state.retry)});continue;}return null;}const result=fn();add('工具返回',tool,{result,remaining:left});return result;}};
    const names=['机器学习','项目实践','深度学习','Python'];const wanted=names.filter(n=>q.includes(n));
    const allowed=/课时|提交|截止|报告|演示/.test(q)&&! /乘|除/.test(q);
    if(state.mode==='direct'){answer='教学预设：没有读取当前资料，不能确认课程安排。';add('教学模拟','单轮直接回答','无工具调用');}
    else if(!allowed){answer='资料不足：超出支持的问题集合。支持指定课程课时、两门课程合计或相差、提交要求和截止日期。';}
    else{
      const found=call('search',{query:q,topK:6},()=>retrieve(q,state.docs).slice(0,6));
      if(!found)answer='执行失败：未获得检索证据。';
      else{
        hits=found;ranked=found.filter(h=>h.score>0).slice(0,6).map(h=>({...h,rerank:h.score+wanted.filter(n=>h.text.includes(n)).length*2+(/课时/.test(q)&&/课时/.test(h.text)?1:0)})).sort((a,b)=>b.rerank-a.rerank);
        add('真实执行','规则重排（非交叉编码器）',{before:hits.map(h=>h.id),after:ranked.map(h=>h.id)});
        if(!ranked.length)answer='资料不足：没有相关证据。';
        else if(state.mode==='workflow'&&(!/课时/.test(q)||!/合计|一共|总共|加/.test(q)||/相差|差多少|减/.test(q)))answer='任务超出固定求和流程的范围。请改问两门已命名课程的合计，或切换可选择其他分支的策略。';
        else if(/课时/.test(q)){
          const subtraction=/减/.test(q);
          const difference=/相差|差多少/.test(q);
          const sum=/合计|一共|总共|加/.test(q);
          const targets=[...wanted].sort((a,b)=>q.indexOf(a)-q.indexOf(b));
          const values=targets.map(name=>{
            const matches=ranked.filter(h=>h.text.includes(name)&&names.filter(n=>h.text.includes(n)).length===1)
              .flatMap(h=>[...h.text.matchAll(/(\d+(?:\.\d+)?)\s*课时/g)].map(m=>({id:h.id,value:Number(m[1])})))
              .filter(h=>Number.isFinite(h.value));
            return {name,matches,unique:[...new Set(matches.map(h=>h.value))]};
          });
          if(!targets.length)answer='证据不足：请明确课程名，不能将所有数字相加。';
          else if(values.some(v=>!v.matches.length))answer='证据不足：缺少 '+values.filter(v=>!v.matches.length).map(v=>v.name).join('、')+' 的课时记录。';
          else if(values.some(v=>v.unique.length>1))answer='证据冲突：同一课程存在不同课时，请先核对原文。';
          else if(state.mode==='rag'){answer='模板摘录（教学模拟）：'+values.map(v=>v.name+' '+v.unique[0]+' 课时 ['+v.matches[0].id+']').join('；')+'。RAG对照只检索，不执行算术。';}
          else{
            const operation=subtraction?'subtract':difference?'difference':sum?'sum':'lookup';
            if(operation==='lookup'&&values.length>1)answer='证据不足：请指定合计或相差，不能擅自加总。';
            else if(operation==='lookup')answer='模板回答（教学模拟）：'+values[0].name+' '+values[0].unique[0]+' 课时 ['+values[0].matches[0].id+']';
            else if(values.length!==2)answer='证据不足：算术示例限定两门已命名课程。';
            else{const nums=values.map(v=>v.unique[0]);const result=call('calc',{operation,values:nums},()=>operation==='sum'?nums[0]+nums[1]:operation==='subtract'?nums[0]-nums[1]:Math.abs(nums[0]-nums[1]));answer=result===null?'执行失败：未获得计算结果。':'模板回答（教学模拟）：'+({sum:'合计 ',subtract:'相减结果 ',difference:'相差 '})[operation]+result+' 课时。来源 '+values.map(v=>'['+v.matches[0].id+']').join('、');}
          }
        }else{const evidence=ranked.filter(h=>/截止/.test(q)?/截止/.test(h.text):/提交|报告|演示/.test(h.text));answer=evidence.length?'模板摘录（教学模拟）：'+evidence.map(h=>'['+h.id+'] '+h.text).join('；'):'资料不足：候选相关但没有所问事实。';}
      }
    }
    add('状态','执行结束',{remaining:left,evidenceIds:ranked.map(h=>h.id),stopReason:answer});add('教学模拟','依据工具结果回答',answer);state.log=log;state.answer=answer;state.lastHits=hits;state.lastRerank=ranked;save();return {log,answer,hits};
  }
  function attention(){const tokens=Array.from(state.text||'我爱学习').slice(0,12),p=Math.min(state.pos,tokens.length-1),d=2;const xs=tokens.map((t,i)=>[(t.codePointAt(0)%13)/13+i*.11,(t.codePointAt(0)%7)/7-i*.07]);const project=(x,type)=>state.head===0?(type==='q'?[x[0],x[1]]:type==='k'?[x[1],x[0]]:[x[0]+x[1],x[0]-x[1]]):(type==='q'?[x[0]*1.8,-x[1]]:type==='k'?[x[0],x[1]*1.3]:[x[1]*2,x[0]*.5]);const q=project(xs[p],'q'),ks=xs.map(x=>project(x,'k')),vs=xs.map(x=>project(x,'v')),scores=ks.map(k=>(q[0]*k[0]+q[1]*k[1])/Math.sqrt(d)),masked=scores.map((x,i)=>state.mask&&i>p?-Infinity:x),mx=Math.max(...masked),ex=masked.map(x=>Math.exp(x-mx)),sum=ex.reduce((a,b)=>a+b,0),weights=ex.map(x=>x/sum),out=[0,1].map(j=>weights.reduce((s,w,i)=>s+w*vs[i][j],0));return {tokens,p,xs,q,ks,vs,scores,masked,weights,out};}
  function mount(container,id){const lesson=lessons[id];if(!lesson){container.innerHTML='<p>课程正在整理。</p>';return;}const render=()=>{if(['qa-project','rag','retrieval','rerank','agent','tools','agent-memory','agent-plan','agent-eval','prompt'].includes(id))renderQA();else if(['sft','pretrain','lora','rlhf','dpo','kv','decoding','autoregressive','decoder','llmeval'].includes(id))renderSpecific();else renderModel();};
    function renderQA(){const activities={prompt:['写出有边界的任务','设置问题为课程名＋课时，观察是否比笼统的“多少”更可执行。'],retrieval:['观察词面召回','比较初检得分；本实验是字符二元组匹配，不是语义向量。'],rerank:['比较初检与重排','运行后查看下方两条排序链；课程名匹配提高分数，候选外证据不能凭重排找回。'],rag:['修改证据再问','将机器学习课时改成24，选择RAG，再检验证据摘录变化。'],agent:['比较固定步骤与观察分支','用“相差多少”比较固定求和流程与 Agent。前者停止并说明适用范围，后者选择计算相差。'],tools:['检查工具JSON','先关闭计算权限运行合计问题，再开启，比较调度与返回。'],'agent-memory':['观察状态延续','运行一次，离开本页再回来；问题、证据和轨迹保存在本地。'],'agent-plan':['设置预算和停止条件','把预算设为1，观察检索后因无法继续计算而停止。'],'agent-eval':['注入失败并限制恢复','打开首次检索失败，先将重试设0，再设1并给预算3。'],'qa-project':['综合验收','分别运行单课、合计、相差、缺项、冲突和资料外问题。']};const activity=activities[id];container.innerHTML='<section class="cr-lab"><p class="cr-label">'+esc(lesson.title)+' · 本地真实检索与计算 / 规则教学模拟</p><h4>'+esc(activity[0])+'</h4><p>'+esc(activity[1])+'</p><label>课程资料（每行一段，可修改）<textarea data-cr="docs" rows="4">'+esc(state.docs)+'</textarea></label><label>问题<input data-cr="question" value="'+esc(state.question)+'"></label><div class="cr-controls"><label>策略<select data-cr="mode"><option value="direct">直接回答（预设）</option><option value="rag">RAG（检索＋模板）</option><option value="agent">Agent（观察后选择分支）</option><option value="workflow">固定工作流（检索→两课求和）</option></select></label><label><input type="checkbox" data-cr="search" '+(state.search?'checked':'')+'>允许检索</label><label><input type="checkbox" data-cr="calc" '+(state.calc?'checked':'')+'>允许计算</label><label>工具调用预算<input type="number" min="0" max="6" data-cr="budget" value="'+state.budget+'"></label><label><input type="checkbox" data-cr="failOnce" '+(state.failOnce?'checked':'')+'>首次检索暂时失败</label><label>最多重试<input type="number" min="0" max="2" data-cr="retry" value="'+state.retry+'"></label><button data-run>运行并查看轨迹</button></div><p>支持：机器学习/项目实践/深度学习/Python课时；两门课程合计或相差；提交要求与截止日期。例：机器学习多少课时？机器学习和项目实践相差多少课时？任意问题不保证支持。每段课时资料应只写一门课。固定工作流处理两课求和，Agent 根据观察分支并可限定重试。</p><output aria-live="polite">'+esc(state.answer||'试试：先运行成功案例，再关闭计算权限或把预算设为 1。')+'</output><ol class="cr-log">'+state.log.map(l=>'<li><b>'+esc(l.status)+' · '+esc(l.tool)+'</b><pre>'+esc(l.detail)+'</pre></li>').join('')+'</ol>'+evidencePanel()+'</section>';container.querySelector('[data-cr="mode"]').value=state.mode;bind();container.querySelector('[data-run]').onclick=()=>{execute();renderQA();};container.querySelectorAll('[data-cite]').forEach(b=>b.onclick=()=>{const el=container.querySelector('[data-paragraph="'+b.dataset.cite+'"]');if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.focus();}});}
    function evidencePanel(){return '<div class="cr-evidence"><h4>编号证据：点击返回原文</h4><div>'+state.docs.split('\n').map((_,i)=>'<button data-cite="'+(i+1)+'">['+(i+1)+']</button>').join(' ')+'</div><h4>初检 → 规则重排</h4><p>'+state.lastHits.map(h=>'['+h.id+'] '+h.score.toFixed(3)).join(' → ')+'</p><p>'+state.lastRerank.map(h=>'['+h.id+'] '+h.rerank.toFixed(3)).join(' → ')+'</p>'+state.docs.split('\n').map((text,i)=>'<p tabindex="-1" data-paragraph="'+(i+1)+'"><b>['+(i+1)+']</b> '+esc(text)+'</p>').join('')+'</div>';}
    function renderSpecific(){
      let controls='',result='',action='',actionLabel='';
      const range=(key,label,min,max,step)=>'<label>'+label+'<input data-cr="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'">'+state[key]+'</label>';
      if(id==='lora'){controls=range('rank','适配秩 r',1,8,1);result='冻结基座8×8=64参数；A为'+state.rank+'×8，B为8×'+state.rank+'；可训练参数共 '+(16*state.rank)+'。低秩不保证必然比全量少：r=8时已达到128。';}
      else if(id==='dpo'||id==='rlhf'){controls=range('beta','参考约束 β',.1,2,.1)+range('margin','优选相对劣选对数概率差（已减去参考差）',-3,3,.1);result=id==='dpo'?'真实数值：−ln σ(β×差) = '+Math.log1p(Math.exp(-state.beta*state.margin)).toFixed(5)+'；将差改为负数相当于偏好方向不一致。':'教学目标示例：奖励1 − β×KL(0.4) = '+(1-state.beta*.4).toFixed(3)+'。调大β会加大偏离参考策略的代价；不运行强化学习。';}
      else if(id==='sft'||id==='pretrain'){controls=range('prob','目标词元概率',.01,.99,.01);result='真实损失 −ln p = '+(-Math.log(state.prob)).toFixed(5)+(id==='sft'?'。指令：[解释课时]；目标：[依据来源回答]。本例仅在回答位置监督，不对提示本身计损失。':'。文本：[我 爱 学习]；监督对：[我→爱]、[我爱→学习]。每个目标来自真实后继词元。');action='train';actionLabel='演示概率向目标移动（非模型训练）';}
      else if(id==='kv'){controls=range('rank','历史词元长度',1,8,1);result='2层、2个KV头、每头2维、K和V各一份：缓存元素=2×2×2×2×'+state.rank+' = '+(16*state.rank)+'。新增1个词元增加16元素，仍需读取历史。上下文窗口限制可读范围；外部记忆需要单独存储检索。';}
      else if(id==='llmeval'){controls='<label>测试题<select data-cr="question"><option>机器学习多少课时？</option><option>机器学习和项目实践相差多少课时？</option><option>火星天气</option></select></label>';result='分别检查：单课程12、相差4、资料外拒答。该标准只检验教学规则，不能证明语言模型能力。当前结果：'+state.answer;action='eval';actionLabel='运行当前测试题';}
      else{controls=range('temperature','温度',.1,2,.1);const logits=[2,1,.2],exp=logits.map(v=>Math.exp(v/state.temperature)),total=exp.reduce((a,b)=>a+b);result='固定小模型候选：[学习,休息,跑步]；logits=[2,1,0.2]；softmax(logits/T) = ['+exp.map(x=>(x/total).toFixed(4)).join(', ')+']。贪心始终取“学习”。当前前缀：'+state.text+state.generation+'。'+(id==='decoder'?'带因果约束，只能使用已见前缀。':'每追加一个词元，都应重新运行模型；此处使用固定分布的明确教学模拟。');action='generate';actionLabel='追加一个贪心词元';}
      container.innerHTML='<section class="cr-lab"><p class="cr-label">'+esc(lesson.title)+' · 节点专属实验</p><p>'+esc(lesson.question)+'</p><div class="cr-flow">'+lesson.trace.split('→').map(x=>'<span>'+esc(x)+'</span>').join(' → ')+'</div>'+controls+'<output aria-live="polite">'+esc(result)+'</output>'+(action?'<button data-specific="'+action+'">'+actionLabel+'</button>':'')+'<p>'+esc(lesson.compare)+'</p></section>';bind();const questionSelect=container.querySelector('select[data-cr="question"]');if(questionSelect)questionSelect.value=state.question;const b=container.querySelector('[data-specific]');if(b)b.onclick=()=>{if(action==='train')state.prob=Math.min(.99,Number(state.prob)+.05*(1-state.prob));else if(action==='generate')state.generation+='学习';else{state.mode='agent';execute();}save();renderSpecific();};
    }
    function renderModel(){const a=attention();container.innerHTML='<section class="cr-lab"><p class="cr-label">同一词元贯穿全程 · 固定小矩阵教学实验，不是预训练大模型</p><div class="cr-controls"><label>输入（最多12字）<input maxlength="12" data-cr="text" value="'+esc(state.text)+'"></label><label>注意力头<select data-cr="head"><option value="0">头 1</option><option value="1">头 2</option></select></label><label><input type="checkbox" data-cr="mask" '+(state.mask?'checked':'')+'>因果掩码</label></div><div class="cr-tokens">'+a.tokens.map((t,i)=>'<button data-pos="'+i+'" aria-pressed="'+(i===a.p)+'">'+esc(t)+'<small>位置 '+i+' · ID '+t.codePointAt(0)+'</small></button>').join('')+'</div><p>本实验用 Unicode 码点作可见教学 ID，并按码点构造二维向量；真实 tokenizer ID 与学习嵌入不同。</p><div class="cr-flow">'+['词元 / ID','嵌入 + 位置','Q / K / V','分数与掩码','权重与输出'].map((t,i)=>'<button data-stage="'+i+'" aria-pressed="'+(state.stage===i)+'">'+t+'</button>').join('<span>→</span>')+'</div><output>'+esc(['选中位置 '+a.p+' 的“'+a.tokens[a.p]+'”，在不同头和掩码下保持跟踪。','位置输入向量：['+a.xs[a.p].map(n=>n.toFixed(3))+']。第一维加入位置×0.11，第二维减位置×0.07。','Q=['+a.q.map(n=>n.toFixed(3))+']；下面每行展示该位置对应的 K 和 V。','分数=Q·K/√2；未来分数置 −∞，再归一化。','汇聚输出=['+a.out.map(n=>n.toFixed(4))+']；两个头应拼接后经过可学习输出投影，本课仅显示单头。'][state.stage])+'</output><div class="cr-table"><table><caption>头 '+(Number(state.head)+1)+' · 查询位置 '+a.p+' · 掩码前后对照</caption><thead><tr><th>来源</th><th>K / V</th><th>原始分数</th><th>掩码后</th><th>权重</th></tr></thead><tbody>'+a.tokens.map((t,i)=>'<tr class="'+(i===a.p?'cr-active':'')+'"><td>'+esc(t)+' @'+i+'</td><td>['+a.ks[i].map(n=>n.toFixed(2))+'] / ['+a.vs[i].map(n=>n.toFixed(2))+']</td><td>'+a.scores[i].toFixed(3)+'</td><td>'+(a.masked[i]===-Infinity?'−∞':a.masked[i].toFixed(3))+'</td><td><meter min="0" max="1" value="'+a.weights[i]+'"></meter> '+a.weights[i].toFixed(4)+'</td></tr>').join('')+'</tbody></table></div><label>正确目标概率 <input type="range" min="0.01" max="0.99" step="0.01" data-cr="prob" value="'+state.prob+'"> '+Number(state.prob).toFixed(2)+'；交叉熵 = −ln(p) = '+(-Math.log(state.prob)).toFixed(4)+'</label><p>训练损失在本地真实计算；没有反向传播或权重训练。LoRA 参数示例：8×8 全量 64；秩2适配 8×2+2×8=32。</p></section>';container.querySelector('[data-cr="head"]').value=state.head;bind();container.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>{state.pos=Number(b.dataset.pos);save();renderModel();});container.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{state.stage=Number(b.dataset.stage);save();renderModel();});}
    function bind(){container.querySelectorAll('[data-cr]').forEach(input=>{input.onchange=()=>{const key=input.dataset.cr;state[key]=input.type==='checkbox'?input.checked:['pos','head','budget','prob','retry','rank','beta','margin','temperature'].includes(key)?Number(input.value):input.value;if(key==='text'){state.text=state.text||'我';state.pos=Math.min(state.pos,Array.from(state.text).length-1);}
      if(['docs','question','mode','search','calc','budget','retry','failOnce'].includes(key)){
        state.log=[];state.answer='';state.lastHits=[];state.lastRerank=[];save();
        const output=container.querySelector('output');
        if(input.closest('.cr-lab')?.querySelector('[data-run]')&&output){
          output.textContent='条件已调整，运行后查看新结果。';
          container.querySelectorAll('.cr-log,.cr-evidence').forEach(el=>el.hidden=true);
          return;
        }
      }
      save();render();};});}
    render();return ()=>{};
  }
  window.CourseRoutes={routes,lessons,mount,computeAttention:attention,retrieve,execute,getState:()=>JSON.parse(JSON.stringify(state))};
}());
