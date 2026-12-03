import csv,json,math
from pathlib import Path
v=Path('validation'); js=json.load(open(v/'javascript-results.json')); checks=[]
def ref(name):
 return [[float(x) for x in row] for row in csv.reader(open(v/f'R_{name}.csv'))]
def flat(x):return [z for row in x for z in row] if x and isinstance(x[0],list) else x
def check(name,a,b,tol=1e-8):
 a,b=flat(a),flat(b); assert len(a)==len(b),(name,len(a),len(b));err=max([abs(x-y) for x,y in zip(a,b)]+[0]);checks.append(dict(check=name,maxAbsoluteError=err,tolerance=tol,passed=err<=tol))
for tag in ['regression','noIntercept']:
 r=js[tag]
 check(tag+' coefficients',[ [c[k] for k in ['estimate','se','t','p','lower','upper']] for c in r['coefficients']],ref(tag+'_coefficients'))
 check(tag+' diagnostics',list(map(list,zip(*[r[k] for k in ['predicted','residuals','standardizedResiduals','leverage','cook']]))),ref(tag+'_diagnostics'))
 check(tag+' metrics',[r[k] for k in ['r2','adjustedR2','rmse','mae','sigma','f','fP']],flat(ref(tag+'_metrics')))
check('VIF',js['regression']['vif'],flat(ref('vif')))
for tag in ['pca','pcaCentered']:
 r=js[tag];rot=ref(tag+'_rotation');scores=ref(tag+'_scores');corr=ref(tag+'_correlation')
 signs=[1 if sum(r['rotation'][j][k]*rot[j][k] for j in range(len(rot)))>=0 else -1 for k in range(len(rot[0]))]
 check(tag+' eigenvalues',r['eigenvalues'],flat(ref(tag+'_eigenvalues')))
 for key,rr in [('rotation',rot),('scores',scores),('correlations',corr)]:check(tag+' '+key,[[x*signs[k] for k,x in enumerate(row)] for row in r[key]],rr)
for tag,r in js['clusters'].items():
 check(tag+' heights',[m['height'] for m in r['tree']['merges']],flat(ref(tag+'_height')))
 # Both cutree and our deterministic renumbering use first source row.
 check(tag+' labels',r['labels'],flat(ref(tag+'_labels')),0)
 check(tag+' silhouette',r['silhouette'],flat(ref(tag+'_silhouette')))
check('PCA Ward heights',[m['height'] for m in js['pcaWard']['tree']['merges']],flat(ref('pcaWard_height')))
check('PCA Ward labels',js['pcaWard']['labels'],flat(ref('pcaWard_labels')),0)
check('Ward all PCA components ARI',[js['pcaWard']['ari']],[1],0)
if (v/'R_FactoMineR_eigenvalues.csv').exists():
 r=js['pca'];n=r['n'];check('FactoMineR eigenvalues (scaled PCA)',r['eigenvalues'],flat(ref('FactoMineR_eigenvalues')))
 coords=ref('FactoMineR_coordinates');signs=[1 if sum(r['correlations'][j][k]*coords[j][k] for j in range(len(coords)))>=0 else -1 for k in range(len(coords[0]))]
 check('FactoMineR variable coordinates',[[x*signs[k] for k,x in enumerate(row)] for row in r['correlations']],coords)
 check('FactoMineR individual contributions',r['individualContributions'],ref('FactoMineR_individualContributions'))
 check('FactoMineR individual cos2',r['individualCos2'],ref('FactoMineR_individualCos2'))
(v/'comparison.json').write_text(json.dumps(checks,indent=2));print('\n'.join(f"{c['check']}: {'PASS' if c['passed'] else 'FAIL'} {c['maxAbsoluteError']:.3g}" for c in checks));assert all(c['passed'] for c in checks)
