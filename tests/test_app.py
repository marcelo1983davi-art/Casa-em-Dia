import pathlib,unittest
B=pathlib.Path(__file__).resolve().parent.parent
class T(unittest.TestCase):
 def test_files(self):
  for f in ["index.html","css/styles.css","js/app.js","js/config.js","manifest.webmanifest","sw.js","version.json","changelog.md","privacidade.html","excluir-conta.html","supabase/schema.sql","icons/icon.svg"]:
   self.assertTrue((B/f).exists(),f)
 def test_version(self):
  for f in ["index.html","js/app.js","sw.js","version.json","changelog.md"]:
   self.assertIn("0.1.0",(B/f).read_text(),f)
 def test_household_only(self):
  s=(B/"supabase/schema.sql").read_text()
  self.assertIn("marcelo1983davi@gmail.com",s);self.assertNotIn("juliana.rpfreitas82@gmail.com",s);self.assertIn("row level security",s)
 def test_no_secret(self):
  self.assertNotIn("service_role",(B/"js/config.js").read_text())
if __name__=="__main__":unittest.main()
