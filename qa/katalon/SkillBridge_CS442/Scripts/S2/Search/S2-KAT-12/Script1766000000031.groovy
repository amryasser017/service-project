import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-12 - Query with surrounding spaces
// Technique: EP valid (spaces) | Data: q='  python  '
// Expected: Same results as 'python' (3 results)
try {
	SB.open('/skills')
	SB.type(SB.SEARCH, '  python  ')
	SB.expectText('main', SB.apiTotal('/skills?q=python') + ' results')
} finally {
	SB.close()
}
