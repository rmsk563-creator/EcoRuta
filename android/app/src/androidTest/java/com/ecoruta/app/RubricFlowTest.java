package com.ecoruta.app;

import static androidx.test.espresso.Espresso.pressBack;
import static org.junit.Assert.assertEquals;

import androidx.test.ext.junit.rules.ActivityScenarioRule;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class RubricFlowTest {
    @Rule public ActivityScenarioRule<MainActivity> app = new ActivityScenarioRule<>(MainActivity.class);

    private String script(String script) throws Exception {
        CompletableFuture<String> result = new CompletableFuture<>();
        app.getScenario().onActivity(activity ->
            activity.getBridge().getWebView().evaluateJavascript(script, result::complete));
        return result.get(5, TimeUnit.SECONDS);
    }

    private void shown(String expression) throws Exception {
        String result = "";
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
        while (System.nanoTime() < deadline) {
            result = script(expression);
            if ("true".equals(result)) return;
            Thread.sleep(200);
        }
        assertEquals(expression, "true", result);
    }

    @Test public void reportPreviewCalculatorAndAndroidBack() throws Exception {
        shown("Boolean(document.querySelector('.app-shell'))");
        script("location.hash = '/help'");
        shown("document.body.innerText.includes('Ayuda y contacto')");
        script("""
            (() => {
              const form = document.querySelector('form.rubric-fields');
              form.querySelector('button').click();
            })()
            """);
        shown("document.querySelector('.rubric-fields [role=alert]')?.textContent.includes('Selecciona un tipo')");
        script("""
            (() => {
              const form = document.querySelector('form.rubric-fields');
              for (const [field, value] of [
                [form.querySelector('select'), 'Problema con un paradero'],
                [form.querySelector('input'), 'Estación Central'],
                [form.querySelector('textarea'), 'La señal de ingreso está dañada.']
              ]) {
                Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
                field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}));
              }
              form.querySelector('button').click();
            })()
            """);
        shown("Boolean(document.querySelector('textarea[readonly]')?.value.includes('Estación Central'))");
        shown("!document.querySelector('a[href^=\"https://wa.me/\"]')");
        script("document.querySelector('nav a[href=\"#/impact\"]').click()");
        shown("document.body.innerText.includes('Tu impacto')");
        script("document.querySelector('a[href=\"#/impact/calculator\"]').click()");
        shown("document.body.innerText.includes('Calculadora ambiental')");
        script("""
            (() => {
              const field = document.querySelector('input[inputmode=decimal]');
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, '4,5');
              field.dispatchEvent(new Event('input', {bubbles:true}));
              document.querySelector('form.rubric-fields input[type=checkbox]').click();
              document.querySelector('form.rubric-fields button').click();
            })()
            """);
        shown("document.body.innerText.includes('60 min') && document.body.innerText.includes('18 min')");
        pressBack();
        shown("document.body.innerText.includes('Tu impacto')");
    }

    @Test public void searchesTransportAndOpensWalkingPlanner() throws Exception {
        shown("Boolean(document.querySelector('.app-shell'))");
        script("document.querySelector('nav a[href=\"#/explore\"]').click()");
        shown("document.body.innerText.includes('Explorar')");
        script("""
            [...document.querySelectorAll('button')]
                .find(button => button.textContent.trim() === 'Transporte')?.click()
            """);
        shown("document.body.innerText.includes('Datos estáticos')");
        script("""
            (() => {
              const field = document.querySelector('input[type=search]');
              const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              set.call(field, 'ninguna estación xyz');
              field.dispatchEvent(new Event('input', {bubbles:true}));
            })()
            """);
        shown("document.body.innerText.includes('No encontramos coincidencias')");
        script("""
            (() => {
              const field = document.querySelector('input[type=search]');
              const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              set.call(field, 'bayovar metro');
              field.dispatchEvent(new Event('input', {bubbles:true}));
            })()
            """);
        shown("document.querySelector('.discovery__card h3')?.textContent.includes('Bayóvar')");
        script("""
            [...document.querySelectorAll('button')]
                .find(button => button.textContent.trim() === 'Ver ficha')?.click()
            """);
        shown("document.querySelector('dialog[open]')?.innerText.includes('Datos estáticos')");
        script("""
            [...document.querySelectorAll('dialog button')]
                .find(button => button.textContent.trim() === 'Planificar caminata')?.click()
            """);
        shown("document.body.innerText.includes('Calcular ruta a pie') && document.body.innerText.includes('Bayóvar')");
    }

}
