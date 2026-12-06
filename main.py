
import webview
from pathlib import Path
from client import APIClient


class Api:
    def __init__(self):
        self.api = APIClient("http://127.0.0.1:8000")

    def listar_estudantes(self):
        return self.api.listar_estudantes()

    def buscar_estudante(self, id):
        return self.api.buscar_estudante(id)
    
    def obter_relatorio(self):
        return self.api.get("/relatorio")


api = Api()

frontend = Path(__file__).parent / "Front-end" / "index.html"

webview.create_window(
    title="Sistema A+ Acadêmico",
    url=frontend.resolve().as_uri(),
    width=1200,
    height=800,
    min_size=(900, 600),
    js_api=api
)

webview.start()
