import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as test from 'tape';
import {generate} from './generate';

const swagger = path.join(__dirname, '..', 'demo', 'swagger-files', 'unit-test-swagger.json');

function listFiles(dir: string): string[] {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

function generateInto(generateForms: boolean): {dest: string, files: string[]} {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'swagger-angular-generator-'));
  generate(swagger, dest, true, false, '/swagger', false, generateForms);
  return {dest, files: listFiles(dest).map(f => path.relative(dest, f))};
}

test('Generates form services and their helpers by default', t => {
  const {dest, files} = generateInto(true);

  t.ok(files.includes(path.join('store', 'forms-shared.module.ts')));
  t.ok(files.includes(path.join('common', 'utils.ts')));
  t.ok(files.includes(path.join('store', 'structures', 'map', 'map.service.ts')));
  t.ok(fs.readFileSync(path.join(dest, 'store', 'structures', 'map', 'map.module.ts')).toString()
    .includes('MapFormService'));

  fs.rmSync(dest, {recursive: true});
  t.end();
});

test('Skips form services and their helpers when forms are disabled', t => {
  const {dest, files} = generateInto(false);

  t.ok(files.some(f => f.endsWith('.module.ts')), 'store modules are still generated');
  t.deepEqual(files.filter(f => f.startsWith(`common${path.sep}`)), [], 'no common helpers');
  t.notOk(files.includes(path.join('store', 'forms-shared.module.ts')), 'no forms-shared.module.ts');
  t.deepEqual(files.filter(f => f.startsWith(`store${path.sep}`) && f.endsWith('.service.ts')), [],
    'no form services');

  for (const file of files) {
    const content = fs.readFileSync(path.join(dest, file)).toString();
    t.notOk(content.includes('@angular/forms'), `${file} does not import @angular/forms`);
    t.notOk(content.includes('FormsSharedModule'), `${file} does not use FormsSharedModule`);
    t.notOk(content.includes('FormService'), `${file} does not use a form service`);
  }

  fs.rmSync(dest, {recursive: true});
  t.end();
});
