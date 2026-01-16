describe('Example.com landing page', () => {
  it('should display the text "Example Domain" on the page', async () => {
    // Step: Open the browser and navigate to the URL
    await browser.url('https://example.com');

    // Step: Locate the main heading element robustly
    const heading = await $('h1');

    // Step: Wait for the heading to exist before interacting
    await heading.waitForExist({ timeout: 5000 });

    // Step: Retrieve the heading text and verify it matches exactly
    const text = await heading.getText();
    expect(text).toBe('Example Domain');
  });
});
