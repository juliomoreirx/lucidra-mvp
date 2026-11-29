import { expect, test } from '@playwright/test';

test.describe('Jornadas críticas E2E e Acessibilidade — Lucidra MVP 01', () => {
  test('Jornada 1: Compra nova, filtros (18k + Quente/Frio) e procedência de preços', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/ar-condicionado/custo-real');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Quanto custa de verdade');

    // Protagonismo do gasto mensal de uso e média anualizada
    await expect(page.getByText('Na conta de luz (mês de uso)')).toBeVisible();
    await expect(page.getByText(/média anual:/i)).toBeVisible();

    // Procedência explícita do universo e aviso de estimativa de linha
    await expect(page.getByText(/Universo considerado:/i)).toBeVisible();

    // Trocar para 18.000 BTU e filtrar Quente/Frio
    await page.getByRole('button', { name: /18\.000 BTU/i }).click();
    await page.getByLabel('Ciclo').selectOption('Quente/Frio');

    // Aviso metodológico de modo exclusivamente refrigeração para Quente/Frio
    await expect(page.getByText(/exclusivamente o consumo em modo/i)).toBeVisible();
    expect(errors).toHaveLength(0);
  });

  test('Jornada 2: Modelo sem preço (30.000+ BTU), entrada manual e atualização imediata do TCO', async ({ page }) => {
    await page.goto('/ar-condicionado/custo-real');

    // Selecionar 30.000+ BTU (sem preços comerciais cadastrados)
    await page.getByRole('button', { name: /30\.000\+ BTU/i }).click();
    await expect(page.getByText('Preço não cadastrado').first()).toBeVisible();
    await expect(page.getByText('Aguardando preço')).toBeVisible();

    // Informar preço manualmente no primeiro card e aplicar
    const firstPriceInput = page.getByPlaceholder('Preço visto na loja (R$)').first();
    await firstPriceInput.fill('4500');
    await page.getByRole('button', { name: 'Aplicar' }).first().click();

    await expect(page.getByText('Seu preço informado').first()).toBeVisible();
    await expect(page.getByText('Aguardando preço')).toHaveCount(0);
  });

  test('Jornada 3: Substituição, busca histórica oficial, manter aparelho e estado compartilhado', async ({ page }) => {
    // Restaurar simulação compartilhada de uso leve (manter aparelho atual)
    await page.goto('/ar-condicionado/custo-real?modo=substituir&btu=12k&h=2&d=15&m=4&t=1.00&ref=share');
    await expect(page.getByText(/simulação compartilhada/i)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /Manter seu equipamento atual/i })).toBeVisible();

    // Pesquisar modelo antigo na base histórica oficial do Inmetro
    const histInput = page.getByPlaceholder(/Buscar modelo antigo em 12\.000 BTU/i);
    await histInput.fill('FTKP12Q5VL');
    await page.getByRole('button', { name: /FTKP12Q5VL/i }).first().click();

    await expect(page.getByText('Registro oficial Inmetro (histórico)')).toBeVisible();
  });

  test('Jornada 4: Mobile (390x844), menu compacto expansível, zero overflow horizontal e acessibilidade', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ['/', '/ar-condicionado/custo-real', '/metodologia', '/privacidade']) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Overflow horizontal detectado em ${route}`).toBe(false);

      // Semântica básica: 1 único <header> (banner), 1 <main>, 1 <h1>
      await expect(page.locator('header')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);

      // Cabeçalho mobile compacto (<= 72px fechado) e menu expansível acessível
      const headerHeight = await page.locator('header').evaluate((el) => el.getBoundingClientRect().height);
      expect(headerHeight, `Header mobile muito alto em ${route}`).toBeLessThanOrEqual(72);

      const menuBtn = page.locator('#mobile-menu-toggle');
      await expect(menuBtn).toBeVisible();
      await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('#mobile-nav-menu')).toBeHidden();

      await menuBtn.click();
      await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#mobile-nav-menu')).toBeVisible();

      // Fecha com Escape e devolve foco ao botão
      await page.keyboard.press('Escape');
      await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('#mobile-nav-menu')).toBeHidden();
      const focusReturned = await page.evaluate(() => document.activeElement?.id === 'mobile-menu-toggle');
      expect(focusReturned).toBe(true);

      // Skip link acessível no primeiro Tab após reload
      await page.reload();
      await page.keyboard.press('Tab');
      const skipFocused = await page.evaluate(
        () => document.activeElement?.getAttribute('href') === '#conteudo-principal'
      );
      expect(skipFocused).toBe(true);
    }
  });
});
