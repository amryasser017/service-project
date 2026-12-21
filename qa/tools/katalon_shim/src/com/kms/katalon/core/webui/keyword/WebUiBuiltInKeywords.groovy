package com.kms.katalon.core.webui.keyword
import java.time.Duration
import org.openqa.selenium.*
import org.openqa.selenium.chrome.*
import org.openqa.selenium.support.ui.*
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.webui.driver.DriverFactory
/** Executable stand-in: each keyword behaves as documented by Katalon, on a real ChromeDriver. */
class WebUiBuiltInKeywords {
  static int DEFAULT_TIMEOUT = 10
  static WebDriver d() { DriverFactory.getWebDriver() }
  static WebDriverWait w(int s) { new WebDriverWait(d(), Duration.ofSeconds(s)) }
  static void fail(String m) { throw new AssertionError(m) }
  static void openBrowser(String url) {
    if (DriverFactory.driver) { try { DriverFactory.driver.quit() } catch (ignored) {} }
    ChromeOptions o = new ChromeOptions(); o.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1366,900')
    DriverFactory.driver = new ChromeDriver(new ChromeDriverService.Builder().usingDriverExecutable(new File(System.getenv('CHROMEDRIVER'))).build(), o)
    if (url) d().get(url)
  }
  static String screenshotOnClose   // set by the runner: evidence of the final page of each case
  static void closeBrowser() {
    if (!DriverFactory.driver) return
    try { if (screenshotOnClose) new File(screenshotOnClose).bytes = ((TakesScreenshot) DriverFactory.driver).getScreenshotAs(OutputType.BYTES) } catch (ignored) {}
    try { DriverFactory.driver.quit() } finally { DriverFactory.driver = null }
  }
  static void navigateToUrl(String url) { d().get(url) }
  static void refresh() { d().navigate().refresh() }
  static void setViewPortSize(int width, int height) { d().manage().window().setSize(new Dimension(width, height)) }
  static WebElement findWebElement(TestObject to, int timeout) { w(timeout).until(ExpectedConditions.presenceOfElementLocated(to.by())) }
  static boolean waitForElementVisible(TestObject to, int timeout) { try { w(timeout).until(ExpectedConditions.visibilityOfElementLocated(to.by())); true } catch (TimeoutException e) { false } }
  static boolean waitForElementClickable(TestObject to, int timeout) { try { w(timeout).until(ExpectedConditions.elementToBeClickable(to.by())); true } catch (TimeoutException e) { false } }
  static boolean waitForElementNotPresent(TestObject to, int timeout) { try { w(timeout).until(ExpectedConditions.numberOfElementsToBe(to.by(), 0)); true } catch (TimeoutException e) { false } }
  static void clearText(TestObject to) { findWebElement(to, DEFAULT_TIMEOUT).clear() }
  static void sendKeys(TestObject to, String strokes) { findWebElement(to, DEFAULT_TIMEOUT).sendKeys(strokes) }
  static void click(TestObject to) { findWebElement(to, DEFAULT_TIMEOUT).click() }
  static void scrollToElement(TestObject to, int timeout) { ((JavascriptExecutor) d()).executeScript('arguments[0].scrollIntoView({block:"center"})', findWebElement(to, timeout)) }
  static void selectOptionByValue(TestObject to, String value, boolean isRegex) { new Select(findWebElement(to, DEFAULT_TIMEOUT)).selectByValue(value) }
  static void selectOptionByIndex(TestObject to, Object range) { new Select(findWebElement(to, DEFAULT_TIMEOUT)).selectByIndex(range as int) }
  static boolean verifyElementAttributeValue(TestObject to, String attributeName, String attributeValue, int timeout) {
    try { w(timeout).until({ WebDriver x -> findWebElement(to, timeout).getAttribute(attributeName) == attributeValue } as java.util.function.Function<WebDriver, Boolean>); true }
    catch (TimeoutException e) { fail("Attribute ${attributeName} of ${to} is not '${attributeValue}'"); false }
  }
  static boolean verifyElementClickable(TestObject to) { WebElement e = findWebElement(to, DEFAULT_TIMEOUT); if (!(e.isDisplayed() && e.isEnabled())) fail("${to} is not clickable"); true }
  static Object executeJavaScript(String script, List arguments) { ((JavascriptExecutor) d()).executeScript(script, (arguments ?: []).toArray()) }
  static void uploadFile(TestObject to, String fileAbsolutePath) { findWebElement(to, DEFAULT_TIMEOUT).sendKeys(fileAbsolutePath) }
}
