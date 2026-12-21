// Runs every Katalon Test Suite of the project the way Katalon does: each test case script in order, pass/fail, screenshot.
import com.kms.katalon.core.configuration.RunConfiguration
import com.kms.katalon.core.webui.driver.DriverFactory
import org.openqa.selenium.OutputType
import org.openqa.selenium.TakesScreenshot
import groovy.json.JsonOutput
def project = new File(args[0]); def out = new File(args[1]); out.mkdirs()
RunConfiguration.projectDir = project.absolutePath
def onlySuite = args.length > 2 ? args[2] : null
def results = []
new File(project, 'Test Suites').listFiles().findAll { it.name.endsWith('.ts') && (!onlySuite || it.name.startsWith(onlySuite)) }.sort { it.name }.each { suite ->
  def xml = new groovy.xml.XmlSlurper().parse(suite)
  println "\n=== ${xml.name} ==="
  xml.testCaseLink.each { link ->
    String tc = link.testCaseId.text()                       // Test Cases/S1/Login/S1-KAT-01
    String id = tc.tokenize('/').last()
    File dir = new File(project, 'Scripts/' + tc.substring('Test Cases/'.length()))
    File script = dir.listFiles().find { it.name.endsWith('.groovy') }
    long t0 = System.currentTimeMillis(); String status = 'PASSED', msg = ''
    com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords.screenshotOnClose = new File(out, id + '.png').absolutePath
    try { new GroovyShell(this.class.classLoader).evaluate(script) }
    catch (Throwable e) { status = 'FAILED'; msg = (e.message ?: e.class.simpleName).readLines().first() }
    finally {
      try { if (DriverFactory.driver) new File(out, id + '.png').bytes = ((TakesScreenshot) DriverFactory.driver).getScreenshotAs(OutputType.BYTES) } catch (ignored) {}
      try { if (DriverFactory.driver) DriverFactory.driver.quit() } catch (ignored) {}
      DriverFactory.driver = null
    }
    println "${status == 'PASSED' ? '✓' : '✗'} ${id}  ${status}${msg ? '  - ' + msg : ''}"
    results << [suite: xml.name.text(), id: id, status: status, message: msg, ms: System.currentTimeMillis() - t0]
  }
}
new File(out, 'results.json').text = JsonOutput.prettyPrint(JsonOutput.toJson(results))
println "\nSUMMARY: ${results.size()} cases, ${results.count { it.status == 'PASSED' }} passed, ${results.count { it.status == 'FAILED' }} failed"
