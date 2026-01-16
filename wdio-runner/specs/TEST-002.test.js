describe('Example.com Learn more flow', () => {
  it('should navigate to example.com, click Learn more, and verify IANA presence', async () => {
    // Step 1: Open the browser and navigate to the URL
    await browser.url('https://example.com');
    // Ensure the page body exists
    const body = await $('body');
    await body.waitForExist({ timeout: 5000 });

    // Step 2: Click the link with text 'Learn more' using robust selectors
    const linkText = 'Learn more';
    // Try exact text selector
    let link = await $(`=${linkText}`);
    if (await link.isExisting()) {
      await link.waitForClickable({ timeout: 5000 });
      await link.click();
    } else {
      // Try partial text selector
      link = await $(`*=${linkText}`);
      if (await link.isExisting()) {
        await link.waitForClickable({ timeout: 5000 });
        await link.click();
      } else {
        // Fallback to XPath contains
        link = await $(`//a[contains(text(),"${linkText}")]`);
        if (await link.isExisting()) {
          await link.waitForClickable({ timeout: 5000 });
          await link.click();
        } else {
          throw new Error(`Link with text "${linkText}" not found`);
        }
      }
    }

    // Step 3: Verify the text 'IANA' is present on the page
    const ianaElement = await $(`//*[contains(text(),"IANA")]`);
    await ianaElement.waitForExist({ timeout: 10000 });
    const ianaText = await ianaElement.getText();
    if (!ianaText.includes('IANA')) {
      throw new Error('IANA text not found on the page');
    }
  });
});
