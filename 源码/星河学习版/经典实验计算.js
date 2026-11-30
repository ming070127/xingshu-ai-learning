/* 固定划分，同样本比较。所有拟合统计仅使用训练行。 */
((root) => {
  'use strict';
  const avg = values => values.reduce((sum, value) => sum + value, 0) / values.length;

  function shuffle(values) {
    let seed = 20261118;
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const other = Math.floor(seed / 4294967296 * (i + 1));
      [result[i], result[other]] = [result[other], result[i]];
    }
    return result;
  }

  function split(rows, spec, y) {
    const indices = rows.map((_, i) => i);
    if (spec.chronological) {
      const cut = Math.floor(indices.length * 0.8);
      return {train: indices.slice(0, cut), test: indices.slice(cut)};
    }
    const train = [], test = [];
    const groups = spec.labels ? Object.keys(spec.labels).map((_, label) => indices.filter(i => y[i] === label)) : [indices];
    for (const group of groups) {
      const order = shuffle(group);
      const count = spec.limited ? Math.max(1, Math.round(1400 * group.length / rows.length)) : order.length;
      const teaching = order.slice(0, count);
      const cut = Math.max(1, Math.round(teaching.length * (spec.limited ? 0.22 : 0.25)));
      test.push(...teaching.slice(0, cut));
      train.push(...teaching.slice(cut));
    }
    return {train, test: test.sort((a, b) => a - b)};
  }

  function prepare(rows, spec, train) {
    const raw = rows.map(row => row[2]);
    const names = [];
    const columns = spec.fields.map((name, f) => {
      if (typeof raw[0][f] === 'number') {
        names.push(name);
        return value => [value];
      }
      const categories = [...new Set(train.map(i => raw[i][f]))].sort();
      names.push(...categories.map(value => name + ' = ' + value));
      return value => categories.map(category => Number(value === category));
    });
    const x = raw.map(row => row.flatMap((value, f) => columns[f](value)));
    const mean = x[0].map((_, f) => avg(train.map(i => x[i][f])));
    const sd = mean.map((m, f) => Math.sqrt(avg(train.map(i => (x[i][f] - m) ** 2))) || 1);
    const scaled = x.map(row => row.map((value, f) => (value - mean[f]) / sd[f]));
    return {x, scaled, names};
  }

  function nearest(x, train, i, k) {
    return train.map(row => ({i: row, d: Math.sqrt(x[row].reduce((sum, value, f) => sum + (value - x[i][f]) ** 2, 0))}))
      .sort((a, b) => a.d - b.d || a.i - b.i).slice(0, k);
  }

  function fitRidge(x, y, train, lambda) {
    const width = x[0].length + 1;
    const gram = Array.from({length: width}, () => Array(width + 1).fill(0));
    for (const i of train) {
      const row = [1, ...x[i]];
      for (let a = 0; a < width; a++) {
        for (let b = 0; b < width; b++) gram[a][b] += row[a] * row[b];
        gram[a][width] += row[a] * y[i];
      }
    }
    for (let f = 1; f < width; f++) gram[f][f] += lambda;
    for (let f = 0; f < width; f++) {
      let pivot = f;
      for (let j = f + 1; j < width; j++) {
        if (Math.abs(gram[j][f]) > Math.abs(gram[pivot][f])) pivot = j;
      }
      [gram[f], gram[pivot]] = [gram[pivot], gram[f]];
      const divisor = gram[f][f];
      gram[f] = gram[f].map(value => value / divisor);
      for (let a = 0; a < width; a++) {
        if (a === f) continue;
        const factor = gram[a][f];
        for (let b = f; b <= width; b++) gram[a][b] -= factor * gram[f][b];
      }
    }
    return gram.map(row => row[width]);
  }

  const winningLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function fitModels(spec, rows, prepared, train, y, settings) {
    const {x, scaled} = prepared;
    const distanceX = settings.scaled ? scaled : x;
    const {knn, tree, predict} = root.ModelLessons.engine;
    if (spec.labels) {
      const cart = tree(x, y, train, settings.depth);
      const methods = [
        {id:'knn', name:'KNN', run:i => knn(distanceX, y, train, distanceX[i], settings.k, 1)},
        {id:'tree', name:'CART 决策树', run:i => predict(cart, x[i])},
      ];
      if (spec.bayes) {
        const {gaussianFit, gaussianPredict} = root.ProjectCases.engine;
        const model = gaussianFit(x, y, train);
        methods.push({id:'bayes', name:'高斯朴素贝叶斯', run:i => gaussianPredict(model, x[i])});
      }
      if (spec.board) {
        const win = Object.keys(spec.labels).indexOf('positive');
        methods.push({id:'rule', name:'三连线规则', run:i => {
          const line = winningLines.find(cells => cells.every(j => rows[i][2][j] === 'x'));
          return {label:line ? win : 1 - win, line};
        }});
      }
      return methods;
    }
    const weights = fitRidge(scaled, y, train, settings.lambda);
    const meanTarget = avg(train.map(i => y[i]));
    return [
      {id:'ridge', name:'岭回归', run:i => {
        const contributions = scaled[i].map((value, f) => value * weights[f + 1]);
        return {value:weights[0] + contributions.reduce((sum, value) => sum + value, 0), contributions, intercept:weights[0]};
      }},
      {id:'knn-reg', name:'KNN 回归', run:i => {
        const near = nearest(distanceX, train, i, settings.k);
        return {value:avg(near.map(row => y[row.i])), near};
      }},
      {id:'mean', name:'训练均值基线', run:() => ({value:meanTarget})},
    ];
  }

  function classificationMetrics(test, y, predictions, size) {
    const matrix = Array.from({length:size}, () => Array(size).fill(0));
    test.forEach((i, n) => matrix[y[i]][predictions[n].label]++);
    const accuracy = matrix.reduce((sum, row, i) => sum + row[i], 0) / test.length;
    const f1 = avg(matrix.map((row, i) => {
      const actual = row.reduce((sum, n) => sum + n, 0);
      const predicted = matrix.reduce((sum, values) => sum + values[i], 0);
      return 2 * row[i] / (actual + predicted || 1);
    }));
    return {matrix, accuracy, f1};
  }

  function regressionMetrics(test, y, predictions) {
    const mean = avg(test.map(i => y[i]));
    const errors = test.map((i, n) => predictions[n].value - y[i]);
    const mse = avg(errors.map(error => error ** 2));
    const variance = avg(test.map(i => (y[i] - mean) ** 2));
    return {mae:avg(errors.map(Math.abs)), rmse:Math.sqrt(mse), r2:variance ? 1 - mse / variance : null};
  }

  function setup(spec, rows) {
    const keys = spec.labels ? Object.keys(spec.labels) : null;
    const y = rows.map(row => keys ? keys.indexOf(row[3]) : row[3]);
    const {train, test} = split(rows, spec, y);
    const prepared = prepare(rows, spec, train);
    const run = settings => fitModels(spec, rows, prepared, train, y, settings).map(model => {
      const predictions = test.map(model.run);
      const metrics = keys ? classificationMetrics(test, y, predictions, keys.length) : regressionMetrics(test, y, predictions);
      return {id:model.id, name:model.name, predictions, metrics};
    });
    return {rows, keys, y, train, test, names:prepared.names, run};
  }
  root.ClassicEngine = {setup};
})(typeof window === 'undefined' ? globalThis : window);
