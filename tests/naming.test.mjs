import test from 'node:test';
import assert from 'node:assert/strict';
import { metadata, filename, paperFromUrl, pdfFromItem } from '../ArxivNames/names.js';
import { firstInstitution, htmlHeader, keywords, researchName } from '../ArxivNames/research.js';

const id = '2612.26994v2';
const info = metadata(`<head>
  <meta name="citation_title" content="Supercharging Visual Generation: Observations, Insights, and Recipes for Scaling Diffusion Reinforcement Learning">
  <meta name="citation_author" content="Wan, Zhenglin">
  <meta content="You, Yang" name="citation_author">
  <meta name="citation_abstract" content="Scaling diffusion RL. Diffusion RL for visual generation.">
</head>`);
const byline = htmlHeader(`<article><h1>Title</h1><p>1]National University of Singapore
  2]KlingAI Research</p><div class="ltx_abstract">Abstract</div></article>`);

test('README example uses the first affiliation and last author', () => {
  assert.equal(info.authors.at(-1), 'Yang You');
  assert.equal(researchName(info, id, {}, byline), 'nus-scaling-diffusion-rl-yang-you.pdf');
  assert.equal(researchName(info, id, {includeId:true}, byline),
    'nus-scaling-diffusion-rl-yang-you-2612.26994v2.pdf');
});

test('skips missing fields and avoids assigning a known second affiliation', () => {
  assert.equal(firstInstitution('1 UnknownLab 2 Stanford University'), '');
  assert.equal(firstInstitution('Abstract This paper uses a Stanford data set.'), '');
  assert.equal(researchName(info, id, {}, ''), 'scaling-diffusion-rl-yang-you.pdf');
  assert.equal(researchName({...info, authors:[]}, id, {}, byline), 'nus-scaling-diffusion-rl.pdf');
  assert.equal(researchName({...info, title:''}, id, {}, byline), null);
});

test('reads both numbered and unnumbered affiliations', () => {
  assert.equal(firstInstitution('1 Peking University 2 Tsinghua University'), 'pku');
  assert.equal(firstInstitution('1 University of Toronto\n2 Google'), 'toronto');
  assert.equal(firstInstitution('Google DeepMind'), 'deepmind');
});

test('preserves method names and abbreviates common research terms', () => {
  assert.equal(keywords('Flow-GRPO: Training Flow Matching Models via Online RL'), 'flow-grpo-online-rl');
  assert.equal(keywords('Scaling Diffusion Reinforcement Learning with Flow Matching Models'), 'scaling-diffusion-rl');
});

test('accepts arXiv links and ignores unrelated downloads and HTML responses', () => {
  const url = 'https://arxiv.org/pdf/' + id;
  assert.equal(pdfFromItem({url, mime:'application/pdf'}).id, id);
  assert.equal(paperFromUrl('https://arxiv.org/html/' + id + '#S1').id, id);
  assert.equal(paperFromUrl('https://arxiv.org/pdf/hep-th/9901001v2.pdf').id, 'hep-th/9901001v2');
  assert.equal(pdfFromItem({url, mime:'text/html'}), null);
  for (const finalUrl of ['https://arxiv.org/abs/'+id, 'https://arxiv.org.example.org/pdf/'+id, 'https://example.org/file.pdf']) {
    assert.equal(pdfFromItem({url, finalUrl}), null);
  }
});

test('retains the short and full title options and limits filename length', () => {
  const title = 'MiniMax Code: Harness Engineering for Agent Efficiency';
  assert.equal(filename(title, id, {style:'brief'}), 'minimax-code-harness.pdf');
  assert.equal(filename(title, id, {style:'full'}), 'minimax-code-harness-engineering-for-agent-efficiency.pdf');
  assert.equal(filename('深度学习：模型压缩', id), '深度学习-模型压缩.pdf');
  assert.equal(filename('..//..', id), null);
  assert.ok(Buffer.byteLength(filename('论'.repeat(400), id, {style:'full', includeId:true})) < 220);
});
