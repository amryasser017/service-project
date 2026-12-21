package qa

import java.time.Duration
import java.util.function.Function
import java.util.regex.Pattern
import org.openqa.selenium.By
import org.openqa.selenium.JavascriptExecutor
import org.openqa.selenium.WebDriver
import org.openqa.selenium.support.ui.ExpectedConditions
import org.openqa.selenium.support.ui.WebDriverWait
import com.kms.katalon.core.annotation.Keyword
import com.kms.katalon.core.configuration.RunConfiguration
import com.kms.katalon.core.testobject.ConditionType
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.webui.driver.DriverFactory
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import groovy.json.JsonOutput
import groovy.json.JsonSlurper
import internal.GlobalVariable

/**
 * SkillBridge keyword library for the CS442 Katalon suites.
 * Every wait is explicit (WebUI.waitFor... / WebDriverWait) - no fixed delays.
 */
class SB {
	static final int T = 20
	static final String ERROR = '[data-testid="form-error"]'
	static final String SEARCH = 'input[type="search"]'
	static final String SKILL_CARD = '[data-testid="skill-card"]'
	static final String EMPTY = '[data-testid="empty-state"]'
	static final String COMPOSER = 'textarea[aria-label="Message"]'
	static final String SEND = 'button[aria-label="Send"]'

	// Object ids must not contain '/' : on Windows Katalon may resolve an id as a file path
	// (an XPath id like //button[...] became an invalid UNC path). The selector itself is a property.
	static String safeId(String prefix, String selector) { prefix + '_' + Integer.toHexString(selector.hashCode()) }
	static TestObject css(String selector) {
		TestObject o = new TestObject(safeId('css', selector))
		o.addProperty('css', ConditionType.EQUALS, selector)
		return o
	}
	static TestObject xpath(String x) {
		TestObject o = new TestObject(safeId('xpath', x))
		o.addProperty('xpath', ConditionType.EQUALS, x)
		return o
	}
	static WebDriver driver() { DriverFactory.getWebDriver() }
	static WebDriverWait waiter() { new WebDriverWait(driver(), Duration.ofSeconds(T)) }

	// ---------------- navigation ----------------
	@Keyword static void open(String path) {
		WebUI.openBrowser('')
		WebUI.setViewPortSize(1366, 900)
		WebUI.navigateToUrl(base() + path)
	}
	@Keyword static void go(String path) { WebUI.navigateToUrl(base() + path) }
	@Keyword static void expectUrl(String part) { waiter().until(ExpectedConditions.urlContains(part)) }
	@Keyword static void expectUrlEndsWith(String end) { waiter().until({ WebDriver d -> d.getCurrentUrl().endsWith(end) } as Function<WebDriver, Boolean>) }

	// ---------------- elements ----------------
	@Keyword static void type(String sel, String text) {
		WebUI.waitForElementVisible(css(sel), T)
		WebUI.clearText(css(sel))
		WebUI.sendKeys(css(sel), text)
	}
	/** Sets long values through the React value setter (thousands of key presses are slow). */
	@Keyword static void fill(String sel, String text) {
		WebUI.waitForElementVisible(css(sel), T)
		def el = WebUI.findWebElement(css(sel), T)
		((JavascriptExecutor) driver()).executeScript('''
			const el = arguments[0], v = arguments[1];
			const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
			Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
			el.dispatchEvent(new Event('input', { bubbles: true }));''', el, text)
	}
	@Keyword static void click(String sel) { clickObject(css(sel)) }
	/** Wait, scroll into view, click; if the browser reports the click as intercepted, click through JavaScript. */
	static void clickObject(TestObject o) {
		WebUI.waitForElementClickable(o, T)
		WebUI.scrollToElement(o, T)
		try { WebUI.click(o) }
		catch (Exception e) { WebUI.executeJavaScript('arguments[0].click()', [WebUI.findWebElement(o, T)]) }
	}
	@Keyword static void clickText(String tag, String text) {
		clickObject(xpath("//${tag}[normalize-space()=" + "'" + text + "'" + " or starts-with(normalize-space(),'" + text + "')]"))
	}
	@Keyword static void select(String sel, String value) {
		WebUI.waitForElementVisible(css(sel), T)
		WebUI.selectOptionByValue(css(sel), value, false)
	}
	@Keyword static void expectVisible(String sel) { assert WebUI.waitForElementVisible(css(sel), T) : "Not visible: ${sel}" }
	@Keyword static void expectGone(String sel) { assert WebUI.waitForElementNotPresent(css(sel), T) : "Still present: ${sel}" }
	@Keyword static void expectText(String sel, String text) {
		WebUI.waitForElementVisible(css(sel), T)
		waiter().until({ WebDriver d -> d.findElements(By.cssSelector(sel)).any { it.getText().contains(text) } } as Function<WebDriver, Boolean>)
	}
	@Keyword static void expectValue(String sel, String value) {
		WebUI.waitForElementVisible(css(sel), T)
		WebUI.verifyElementAttributeValue(css(sel), 'value', value, T)
	}
	@Keyword static void expectToast(String kind, String text) { expectText("[data-testid=\"toast-${kind}\"]", text) }
	@Keyword static void expectLastMine(String text) {
		waiter().until({ WebDriver d ->
			def mine = d.findElements(By.cssSelector('[data-testid="message"][data-mine="true"]'))
			(mine && mine.last().getText().contains(text) && mine.last().getAttribute('data-pending') == 'false') as Boolean
		} as Function<WebDriver, Boolean>)
	}

	// ---------------- API helpers (setup only, not under test here) ----------------
	static String base() { GlobalVariable.BASE_URL as String }
	static String str(Object v) { v as String }
	static Map http(String method, String path, Map body = null, String token = null) {
		HttpURLConnection c = (HttpURLConnection) new URL((GlobalVariable.API_URL as String) + path).openConnection()
		c.setRequestMethod(method)
		c.setRequestProperty('Content-Type', 'application/json')
		if (token) c.setRequestProperty('Authorization', 'Bearer ' + token)
		if (body != null) { c.setDoOutput(true); c.getOutputStream().write(JsonOutput.toJson(body).getBytes('UTF-8')) }
		int code = c.getResponseCode()
		Map data = (Map) new JsonSlurper().parse(code < 400 ? c.getInputStream() : c.getErrorStream(), 'UTF-8')
		if (code >= 400) throw new IllegalStateException("API ${method} ${path} -> ${code}: ${data?.message}")
		return data
	}
	static String token(String email) { http('POST', '/auth/login', [email: email, password: str(GlobalVariable.QA_PASSWORD)]).token as String }
	@Keyword static int apiTotal(String path) { http('GET', path).total as int }
	/** Waits for the "N result(s)" line, or the empty state when the API says there are no results. */
	@Keyword static void expectResultCount(String apiPath) {
		int n = apiTotal(apiPath)
		if (n == 0) expectVisible(EMPTY)
		else expectText('main', n + (n == 1 ? ' result' : ' results'))
	}
	/** Looks up runtime ids (Nour's user id) once per run. Call it before building a URL from GlobalVariable.S3B_ID. */
	@Keyword static void init() {
		if (!GlobalVariable.S3B_ID) GlobalVariable.S3B_ID = (http('POST', '/auth/login', [email: str(GlobalVariable.S3B_EMAIL), password: str(GlobalVariable.QA_PASSWORD)]).user as Map).id
	}

	// ---------------- auth ----------------
	@Keyword static void loginUI(String email, String password) {
		open('/login')
		type('#email', email)
		type('#password', password)
		click('[data-testid="login-submit"]')
	}
	/** Fast sign in: token from the API stored exactly like the web client stores it. */
	@Keyword static void loginAs(String email, String path) {
		init()
		String t = token(email)
		open('/login')
		WebUI.executeJavaScript("localStorage.setItem('sb.token', arguments[0])", [t])
		go(path)
	}
	@Keyword static void register(String name, String email, String password) {
		open('/register')
		type('#name', name)
		type('#email', email)
		type('#password', password)
		click('[data-testid="register-submit"]')
	}
	@Keyword static String uniqueEmail(String p) { "${p}.${System.currentTimeMillis()}@qa.skillbridge.dev" }
	@Keyword static String emailOfLength(int n) {
		String local = ('k' + System.currentTimeMillis()).padRight(n - '@qa.dev'.length(), 'x')
		return local + '@qa.dev'
	}

	// ---------------- module helpers ----------------
	@Keyword static void openChat() {
		init()
		String t = token(str(GlobalVariable.S3A_EMAIL))
		String conv = (http('POST', '/conversations', [userId: str(GlobalVariable.S3B_ID)], t).conversation as Map).id as String
		open('/login')
		WebUI.executeJavaScript("localStorage.setItem('sb.token', arguments[0])", [t])
		go('/messages?c=' + conv)
		WebUI.waitForElementVisible(css(COMPOSER), T)
	}
	@Keyword static void openExperienceForm() {
		loginAs(str(GlobalVariable.S3A_EMAIL), '/experiences/new')
		waiter().until({ WebDriver d -> d.findElements(By.cssSelector('#c option')).size() > 1 } as Function<WebDriver, Boolean>)
	}
	static final Map VALID = [
		'#t': 'Reducing scrap on line 3 with daily huddles',
		'#s': 'Ten-minute shift huddles cut scrap by a third in two months.',
		'#f': 'Manufacturing',
		'#challenge': 'Scrap on line 3 was double the plant average and nobody knew why.',
		'#approach': 'We started a ten-minute huddle at every shift change and tracked defects on a whiteboard.',
		'#lessons': 'Operators already knew the causes; they needed a place to say it.']
	@Keyword static void fillExperience(Map overrides) {
		(VALID + overrides).each { k, v -> fill(k as String, v as String) }
		WebUI.selectOptionByIndex(css('#c'), 1)
	}
	@Keyword static void attach(String file) {
		String dir = str(GlobalVariable.FIXTURES) ?: (RunConfiguration.getProjectDir() + '/Data Files/fixtures')
		WebUI.uploadFile(css('input[type="file"]'), new File(dir, file).getAbsolutePath())
	}
	@Keyword static void close() { WebUI.closeBrowser() }
}
