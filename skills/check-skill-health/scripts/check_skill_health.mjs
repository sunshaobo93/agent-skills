#!/usr/bin/env node
// Local, bounded inspection. The target is data. Never import, launch or log it.
import fs from 'node:fs';
import path from 'node:path';

const LIMIT = {skills:100, entries:3000, depth:10, file:1024*1024,
               bytes:12*1024*1024, notices:150, links:500};
const decoder = new TextDecoder('utf-8', {fatal:true});
const nameRule = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safePart = s => s && s !== '.' && s !== '..' &&
  !/[\x00-\x1f\x7f:\\/<>|"?*]|[. ]$/.test(s) &&
  !/^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(s);
const stop = code => { throw new Error(code); };
const stat = p => fs.lstatSync(p,{throwIfNoEntry:false});

// Explicit local inputs only. Check each ancestor before visiting children.
function localDir(raw) {
  if (!raw || /^[\\/]{2}/.test(raw) || /[\x00-\x1f\x7f]/.test(raw) ||
      (/^[a-z]:/i.test(raw) && (process.platform!=='win32'|| !/^[a-z]:[\\/]/i.test(raw)))) stop('path');
  const abs=path.resolve(raw);
  const base=path.parse(abs).root;
  if (!base || /^[\\/]{2}/.test(base) || base===abs) stop('path');
  let p=base;
  for (const part of abs.slice(base.length).split(path.sep)) {
    if (!safePart(part)) stop('path');
    p=path.join(p,part);
    const st=stat(p);
    if (!st?.isDirectory() || st.isSymbolicLink()) stop('directory');
  }
  return p;
}
function children(p,max) {
  const dir=fs.opendirSync(p), result=[];
  try {
    for (let e;(e=dir.readSync());) {
      if (result.length>=max) stop('entries');
      result.push(e.name);
    }
  } finally { dir.closeSync(); }
  return result.sort();
}
function scan(folder,number) {
  const issues=[],inventory=new Map();
  let bytes=0,entries=0,jsonChecked=0,sourceSkipped=0;
  function flag(level,code,location,line) {
    if (issues.length>=LIMIT.notices) stop('notices');
    issues.push({level,code,location,...(line?{line}:{})});
  }
  function visit(dir,rel,depth) {
    if (depth>LIMIT.depth) stop('depth');
    for (const part of children(dir,LIMIT.entries-entries)) {
      if (++entries>LIMIT.entries) stop('entries');
      if (!safePart(part)) { flag('error','invalid-name','tree');continue; }
      const file=path.join(dir,part), key=rel+part;
      if ((!rel && ['agents','scripts','references','assets'].includes(part.toLowerCase()) &&
           part.toLowerCase()!==part) || (key.toLowerCase()==='agents/openai.yaml' && key!=='agents/openai.yaml')) {
        flag('warning','noncanonical-case','tree');
      }
      const st=stat(file);
      if (!st || st.isSymbolicLink() || (!st.isDirectory() && !st.isFile()) ||
          (st.isFile() && st.nlink!==1)) {
        flag('error','link-or-special-file','tree'); continue;
      }
      if (/^(?:\.git|\.svn|\.hg|\.env(?:\..*)?|\.ssh|node_modules|__pycache__|runtime)$/i.test(part)) {
        flag('warning','excluded-item','tree');continue;
      }
      inventory.set(key,{file,st});
      if (st.isDirectory()) visit(file,key+'/',depth+1);
    }
  }
  function read(key) {
    const {file,st}=inventory.get(key);
    if (!st.isFile() || st.size>LIMIT.file || (bytes+=st.size)>LIMIT.bytes) stop('limits');
    const fd=fs.openSync(file,fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW||0));
    try {
      const check=fs.fstatSync(fd);
      if (!check.isFile() || check.ino!==st.ino || check.dev!==st.dev ||
          check.size!==st.size || check.nlink!==1) stop('changed');
      const buf=Buffer.alloc(st.size);
      let pos=0;
      while(pos<buf.length) {
        const size=fs.readSync(fd,buf,pos,buf.length-pos,pos);
        if (!size) stop('short');
        pos+=size;
      }
      return decoder.decode(buf).replace(/\r\n?/g,'\n');
    } finally {fs.closeSync(fd);}
  }
  function entry() {
    const loc='SKILL.md';
    if (!inventory.get(loc)?.st.isFile()) return flag('error','missing-entry',loc);
    const lines=read(loc).split('\n');
    const end=lines.indexOf('---',1);
    if(lines[0]!=='---'||end<2) return flag('error','frontmatter-delimiters',loc);
    const fields=new Map();
    for(let i=1;i<end;i++) {
      const line=lines[i];
      if (!line.trim() || line.trimStart().startsWith('#')) continue;
      const m=/^([a-zA-Z][\w-]*):(?:[ \t]+(.*))?$/.exec(line);
      if (!m) {flag('warning','yaml-unverified',loc,i+1);continue;}
      const k=m[1];
      if(fields.has(k)) {flag('error','duplicate-key',loc,i+1);continue;}
      const raw=(m[2]||'').trim();
      if(raw.startsWith('#')) {fields.set(k,'');continue;}
      let v=raw;
      if(/^[|>][+-]?$/.test(raw)) {
        const vals=[];
        while(i+1<end && (/^ +/.test(lines[i+1])||!lines[i+1].trim())) vals.push(lines[++i].trim());
        v=vals.join(' ').trim();
      } else if (raw.startsWith('"')) {
        try {v=JSON.parse(raw);}catch {flag('warning','quoted-yaml-unverified',loc,i+1);v='';}
      } else if (raw.startsWith("'")) {
        if (!/^'(?:[^']|'')*'$/.test(raw)) {flag('warning','quoted-yaml-unverified',loc,i+1);v='';}
        else v=raw.slice(1,-1).replace(/''/g,"'");
      } else if (raw && /:\s|:$/.test(raw)) {
        flag('error','quote-colon-in-value',loc,i+1);
      } else if (!raw || /^[\[\]{},!&*%@~]|^[-?](?:\s|$)|\s#|^(?:true|false|null)$/i.test(raw)) {
        flag('warning','yaml-unverified',loc,i+1);
      }
      fields.set(k,v);
    }
    const n=fields.get('name')||'';
    if (!nameRule.test(n)||n.length>64) flag('error','invalid-name',loc);
    if(n!==path.basename(folder)) flag('warning','folder-name-mismatch',loc);
    if (!fields.get('description')?.trim()) flag('error','missing-description',loc);
    if(!lines.slice(end+1).join('').trim())flag('error','empty-body',loc);
    let fence='',links=0;
    for (let i=end+1;i<lines.length;i++) {
      const row=lines[i];
      if(row.length>8192 || row.split('[').length>65) {flag('warning','long-line-unverified',loc,i+1);continue;}
      const token=/^ {0,3}(`{3,}|~{3,})/.exec(row)?.[1];
      if(token){
        if (!fence) fence=token;
        else if(token[0]===fence[0] && token.length>=fence.length) fence='';
        continue;
      }
      if(fence) continue;
      const prose=row.replace(/`[^`]*`/g,'');
      for(const m of prose.matchAll(/\[[^\]\n]*\]\(([^)\n]*)\)/g)) {
        if(++links>LIMIT.links)stop('links');
        const target=m[1].trim();
        if (/^(?:https?:\/\/|mailto:|#)/i.test(target))continue;
        if (!target || target.includes('(')) {flag('warning','link-unverified',loc,i+1);continue;}
        let value;
        try {value=decodeURIComponent(target.split(/[?#]/)[0].replace(/\s+["'].*$/,'').replace(/^<|>$/g,''));}
        catch {flag('warning','link-unverified',loc,i+1);continue;}
        const parts=value.replace(/^\.\//,'').replace(/\/$/,'').split('/');
        if(parts.some(p=>!safePart(p))) {flag('warning','outside-or-unsafe-link',loc,i+1);continue;}
        // Look up a previously enumerated name. Never stat a Markdown link.
        if(!inventory.has(parts.join('/')))flag('error','missing-local-link',loc,i+1);
      }
    }
    if(fence)flag('warning','unclosed-fence',loc);
    const ui='agents/openai.yaml';
    if(!inventory.get(ui)?.st.isFile()) flag('warning','missing-ui',ui);
    else {
      const lines=read(ui).split('\n');
      let inside=false,found=false;
      const values=new Map();
      for(const line of lines){
        if(!line.trim() || line.trimStart().startsWith('#')) continue;
        if(!/^\s/.test(line)){
          inside=/^interface:[ \t]*$/.test(line);
          if(inside && found)flag('error','duplicate-interface',ui);
          found=found||inside;
          continue;
        }
        if(!inside)continue;
        const m=/^  ([a-z_]+):(?:[ \t]+(.*))?$/.exec(line);
        if(!m)continue;
        if(values.has(m[1]))flag('error','duplicate-ui-key',ui);
        let v=(m[2]||'').trim();
        if(v.startsWith('#'))v='';
        else if(v.startsWith('"')){
          try {v=JSON.parse(v).trim();}catch {v='';}
        }else if(v.startsWith("'")){
          v=v.endsWith("'")?v.slice(1,-1).trim():'';
        }else v=v.split(/\s+#/)[0].trim();
        values.set(m[1],v);
      }
      if(!found)flag('warning','ui-interface',ui);
      for(const key of ['display_name','short_description','default_prompt']){
        const field=values.get(key);
        if(!field)flag('warning','ui-'+key,ui);
        else if(key==='default_prompt' &&
          !(field.match(/\$[a-zA-Z0-9_-]+/g)||[]).includes('$'+n))flag('warning','ui-prompt-name',ui);
      }
    }
  }
  try {
    visit(folder,'',0);
    entry();
    for(const [key,{st}] of inventory) {
      if(!st.isFile())continue;
      if(key.toLowerCase()==='.skill-health.json') {
        flag('warning','manifest-ignored','tree');continue;
      }
      if(!key.startsWith('scripts/'))continue;
      if(!/\.json$/i.test(key)){sourceSkipped++;continue;}
      const data=read(key);
      try{JSON.parse(data);}catch{flag('error','invalid-json','scripts');}
      jsonChecked++;
    }
    if(sourceSkipped)flag('warning','source-syntax-not-tested','scripts');
  } catch {
    issues.push({level:'error',code:'incomplete-or-limit',location:'tree'});
  }
  return {number,entries,jsonChecked,sourceSkipped,issues};
}
const args=process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node check_skill_health.mjs [--root] <local-directory> [--json] [--no-interface]');
} else {
  try {
    const flags=args.filter(a=>a.startsWith('-'));
    const paths=args.filter(a=>!a.startsWith('-'));
    if(paths.length!==1 || flags.some(x=>!['--root','--json','--no-interface'].includes(x)))stop('usage');
    const dir=localDir(paths[0]);
    let folders=[dir],skippedRoots=0;
    if(flags.includes('--root')) {
      folders=[];
      for(const part of children(dir,LIMIT.skills)) {
        if(!safePart(part)||part.startsWith('.')){skippedRoots++;continue;}
        const candidate=path.join(dir,part), s=stat(candidate);
        if(!s?.isDirectory() || s.isSymbolicLink()){skippedRoots++;continue;}
        folders.push(candidate);
      }
    }
    if(!folders.length)stop('empty');
    const reports=folders.map((p,i)=>scan(p,i+1));
    const errors=reports.reduce((s,r)=>s+r.issues.filter(x=>x.level==='error').length,0);
    const warnings=reports.reduce((s,r)=>s+r.issues.filter(x=>x.level==='warning').length,0);
    const result={mode:'static',errors,warnings,skippedRoots,reports};
    if(flags.includes('--json'))console.log(JSON.stringify(result));
    else {
      for (const r of reports) {
        console.log('Target #'+r.number+'  entries='+r.entries+'  JSON checks='+r.jsonChecked);
        for(const i of r.issues)console.log(' ',i.level,i.code,i.location,i.line||'');
      }
      console.log('Static only. Errors='+errors+' warnings='+warnings+' skipped roots='+skippedRoots);
    }
    process.exitCode=errors?1:(warnings||skippedRoots?3:0);
  } catch {
    const msg='Invalid options, unsupported path, missing local directory or scan limit.';
    if(args.includes('--json'))console.log(JSON.stringify({mode:'static',error:'incomplete'}));
    else console.error(msg);
    process.exitCode=2;
  }
}
